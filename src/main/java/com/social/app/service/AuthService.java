package com.social.app.service;

import com.social.app.config.JwtTokenProvider;
import com.social.app.dto.request.LoginRequest;
import com.social.app.dto.request.RegisterRequest;
import com.social.app.dto.response.AuthResponse;
import com.social.app.dto.response.UserSummaryDto;
import com.social.app.entity.User;
import com.social.app.exception.BadRequestException;
import com.social.app.exception.UnauthorizedException;
import com.social.app.repository.UserRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider tokenProvider;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtTokenProvider tokenProvider) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.tokenProvider = tokenProvider;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("Passwords do not match");
        }

        if (userRepository.existsByUsername(request.getUsername().trim())) {
            throw new BadRequestException("Username is already taken");
        }

        if (userRepository.existsByEmail(request.getEmail().trim().toLowerCase())) {
            throw new BadRequestException("Email is already registered");
        }

        User user = new User();
        user.setName(request.getName().trim());
        user.setUsername(request.getUsername().trim().toLowerCase());
        user.setEmail(request.getEmail().trim().toLowerCase());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setCreatedAt(LocalDateTime.now());
        user.setLastSeen(LocalDateTime.now());

        User savedUser = userRepository.save(user);

        String token = tokenProvider.generateTokenFromUsername(savedUser.getUsername());
        UserSummaryDto userSummary = mapToSummary(savedUser, savedUser.getId());
        userSummary.setRelationshipStatus("SELF");

        return new AuthResponse(token, userSummary);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String input = request.getUsernameOrEmail().trim();
        User user = userRepository.findByUsernameOrEmail(input, input.toLowerCase())
                .orElseThrow(() -> new BadRequestException("Invalid username/email or password"));

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(user.getUsername(), request.getPassword())
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);

        user.setLastSeen(LocalDateTime.now());
        userRepository.save(user);

        String token = tokenProvider.generateToken(authentication);
        UserSummaryDto userSummary = mapToSummary(user, user.getId());
        userSummary.setRelationshipStatus("SELF");

        return new AuthResponse(token, userSummary);
    }

    @Transactional(readOnly = true)
    public User getCurrentAuthenticatedUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated() || "anonymousUser".equals(authentication.getPrincipal())) {
            throw new UnauthorizedException("User is not authenticated");
        }

        String username = authentication.getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new UnauthorizedException("Authenticated user not found"));
    }

    @Transactional
    public void updateCurrentUserLastSeen() {
        try {
            User user = getCurrentAuthenticatedUser();
            user.setLastSeen(LocalDateTime.now());
            userRepository.save(user);
        } catch (Exception ignored) {
        }
    }

    public UserSummaryDto mapToSummary(User user, Long currentUserId) {
        if (user == null) return null;
        UserSummaryDto dto = new UserSummaryDto(
                user.getId(),
                user.getName(),
                user.getUsername(),
                user.getEmail(),
                user.getProfilePicture(),
                user.getBio(),
                user.getLastSeen()
        );
        if (user.getId().equals(currentUserId)) {
            dto.setRelationshipStatus("SELF");
        }
        return dto;
    }
}
