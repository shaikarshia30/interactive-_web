package com.social.app.service;

import com.social.app.dto.request.PasswordChangeRequest;
import com.social.app.dto.request.ProfileUpdateRequest;
import com.social.app.dto.response.UserProfileDto;
import com.social.app.dto.response.UserSummaryDto;
import com.social.app.entity.User;
import com.social.app.exception.BadRequestException;
import com.social.app.exception.ResourceNotFoundException;
import com.social.app.repository.FriendshipRepository;
import com.social.app.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final FriendshipRepository friendshipRepository;
    private final FriendService friendService;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository,
                       FriendshipRepository friendshipRepository,
                       FriendService friendService,
                       PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.friendshipRepository = friendshipRepository;
        this.friendService = friendService;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UserSummaryDto> searchUsers(String query, User currentUser) {
        if (query == null || query.trim().isEmpty()) {
            return Collections.emptyList();
        }

        List<User> users = userRepository.searchUsers(query.trim());
        return users.stream()
                .map(u -> friendService.enrichWithRelationship(u, currentUser.getId()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public UserProfileDto getUserProfile(Long userId, User currentUser) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        long friendsCount = friendshipRepository.countFriendshipsByUser(user);
        UserSummaryDto summary = friendService.enrichWithRelationship(user, currentUser.getId());

        UserProfileDto dto = new UserProfileDto();
        dto.setId(user.getId());
        dto.setName(user.getName());
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        dto.setProfilePicture(user.getProfilePicture());
        dto.setBio(user.getBio());
        dto.setCreatedAt(user.getCreatedAt());
        dto.setLastSeen(user.getLastSeen());
        dto.setFriendsCount(friendsCount);
        dto.setRelationshipStatus(summary.getRelationshipStatus());

        return dto;
    }

    @Transactional
    public UserProfileDto updateProfile(ProfileUpdateRequest request, User currentUser) {
        String newEmail = request.getEmail().trim().toLowerCase();
        if (!newEmail.equalsIgnoreCase(currentUser.getEmail())) {
            if (userRepository.existsByEmail(newEmail)) {
                throw new BadRequestException("Email is already taken by another user");
            }
            currentUser.setEmail(newEmail);
        }

        currentUser.setName(request.getName().trim());
        currentUser.setBio(request.getBio() != null ? request.getBio().trim() : null);
        currentUser.setProfilePicture(request.getProfilePicture() != null ? request.getProfilePicture().trim() : null);

        User saved = userRepository.save(currentUser);
        return getUserProfile(saved.getId(), saved);
    }

    @Transactional
    public void changePassword(PasswordChangeRequest request, User currentUser) {
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("New password and confirm password do not match");
        }

        if (!passwordEncoder.matches(request.getCurrentPassword(), currentUser.getPassword())) {
            throw new BadRequestException("Current password is incorrect");
        }

        if (passwordEncoder.matches(request.getNewPassword(), currentUser.getPassword())) {
            throw new BadRequestException("New password must be different from current password");
        }

        currentUser.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(currentUser);
    }
}
