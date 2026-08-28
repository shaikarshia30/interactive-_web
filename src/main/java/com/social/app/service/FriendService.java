package com.social.app.service;

import com.social.app.dto.response.FriendDto;
import com.social.app.dto.response.FriendRequestDto;
import com.social.app.dto.response.UserSummaryDto;
import com.social.app.entity.*;
import com.social.app.exception.BadRequestException;
import com.social.app.exception.ResourceNotFoundException;
import com.social.app.exception.UnauthorizedException;
import com.social.app.repository.FriendRequestRepository;
import com.social.app.repository.FriendshipRepository;
import com.social.app.repository.MessageRepository;
import com.social.app.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class FriendService {

    private final FriendRequestRepository friendRequestRepository;
    private final FriendshipRepository friendshipRepository;
    private final UserRepository userRepository;
    private final MessageRepository messageRepository;
    private final NotificationService notificationService;

    public FriendService(FriendRequestRepository friendRequestRepository,
                         FriendshipRepository friendshipRepository,
                         UserRepository userRepository,
                         MessageRepository messageRepository,
                         NotificationService notificationService) {
        this.friendRequestRepository = friendRequestRepository;
        this.friendshipRepository = friendshipRepository;
        this.userRepository = userRepository;
        this.messageRepository = messageRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public FriendRequestDto sendFriendRequest(Long receiverId, User sender) {
        if (sender.getId().equals(receiverId)) {
            throw new BadRequestException("You cannot send a friend request to yourself");
        }

        User receiver = userRepository.findById(receiverId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + receiverId));

        if (friendshipRepository.existsFriendshipBetween(sender, receiver)) {
            throw new BadRequestException("You are already friends with " + receiver.getName());
        }

        Optional<FriendRequest> existingPending = friendRequestRepository.findRequestBetweenUsers(sender, receiver, RequestStatus.PENDING);
        if (existingPending.isPresent()) {
            FriendRequest req = existingPending.get();
            if (req.getSender().getId().equals(sender.getId())) {
                throw new BadRequestException("A friend request is already pending for this user");
            } else {
                throw new BadRequestException("This user has already sent you a friend request. Check your incoming requests!");
            }
        }

        FriendRequest request = new FriendRequest(sender, receiver);
        FriendRequest saved = friendRequestRepository.save(request);

        // Send notification to receiver
        notificationService.createNotification(
                receiver,
                sender,
                NotificationType.FRIEND_REQUEST,
                saved.getId(),
                sender.getName() + " sent you a friend request."
        );

        return mapToRequestDto(saved, sender.getId());
    }

    @Transactional
    public FriendDto acceptFriendRequest(Long requestId, User currentUser) {
        FriendRequest request = friendRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Friend request not found"));

        if (!request.getReceiver().getId().equals(currentUser.getId())) {
            throw new UnauthorizedException("Only the recipient can accept this friend request");
        }

        if (request.getStatus() != RequestStatus.PENDING) {
            throw new BadRequestException("Friend request is already " + request.getStatus().name().toLowerCase());
        }

        request.setStatus(RequestStatus.ACCEPTED);
        friendRequestRepository.save(request);

        User sender = request.getSender();

        // Create friendship
        Friendship friendship = new Friendship(currentUser, sender);
        Friendship savedFriendship = friendshipRepository.save(friendship);

        // Send notification to sender
        notificationService.createNotification(
                sender,
                currentUser,
                NotificationType.FRIEND_ACCEPT,
                savedFriendship.getId(),
                currentUser.getName() + " accepted your friend request."
        );

        return mapToFriendDto(savedFriendship, currentUser.getId());
    }

    @Transactional
    public void rejectFriendRequest(Long requestId, User currentUser) {
        FriendRequest request = friendRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Friend request not found"));

        if (!request.getReceiver().getId().equals(currentUser.getId())) {
            throw new UnauthorizedException("Only the recipient can reject this friend request");
        }

        if (request.getStatus() != RequestStatus.PENDING) {
            throw new BadRequestException("Friend request is already " + request.getStatus().name().toLowerCase());
        }

        request.setStatus(RequestStatus.REJECTED);
        friendRequestRepository.save(request);
    }

    @Transactional
    public void cancelFriendRequest(Long requestId, User currentUser) {
        FriendRequest request = friendRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Friend request not found"));

        if (!request.getSender().getId().equals(currentUser.getId())) {
            throw new UnauthorizedException("Only the sender can cancel this friend request");
        }

        if (request.getStatus() != RequestStatus.PENDING) {
            throw new BadRequestException("Cannot cancel a non-pending friend request");
        }

        friendRequestRepository.delete(request);
    }

    @Transactional
    public void removeFriend(Long friendUserId, User currentUser) {
        User friendUser = userRepository.findById(friendUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + friendUserId));

        if (!friendshipRepository.existsFriendshipBetween(currentUser, friendUser)) {
            throw new BadRequestException("You are not friends with " + friendUser.getName());
        }

        friendshipRepository.deleteFriendshipBetween(currentUser, friendUser);

        // Also clean up any prior accepted friend requests between them
        List<FriendRequest> requests = friendRequestRepository.findAllRequestsBetweenUsers(currentUser, friendUser);
        if (!requests.isEmpty()) {
            friendRequestRepository.deleteAll(requests);
        }
    }

    @Transactional(readOnly = true)
    public List<FriendDto> getFriends(User currentUser) {
        List<Friendship> friendships = friendshipRepository.findAllFriendshipsByUser(currentUser);

        return friendships.stream().map(f -> mapToFriendDto(f, currentUser.getId())).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<FriendRequestDto> getIncomingRequests(User currentUser) {
        return friendRequestRepository.findByReceiverAndStatusOrderByCreatedAtDesc(currentUser, RequestStatus.PENDING)
                .stream()
                .map(req -> mapToRequestDto(req, currentUser.getId()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<FriendRequestDto> getOutgoingRequests(User currentUser) {
        return friendRequestRepository.findBySenderAndStatusOrderByCreatedAtDesc(currentUser, RequestStatus.PENDING)
                .stream()
                .map(req -> mapToRequestDto(req, currentUser.getId()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public boolean areFriends(User u1, User u2) {
        return friendshipRepository.existsFriendshipBetween(u1, u2);
    }

    @Transactional(readOnly = true)
    public UserSummaryDto enrichWithRelationship(User targetUser, Long currentUserId) {
        if (targetUser == null) return null;
        UserSummaryDto dto = new UserSummaryDto(
                targetUser.getId(),
                targetUser.getName(),
                targetUser.getUsername(),
                targetUser.getEmail(),
                targetUser.getProfilePicture(),
                targetUser.getBio(),
                targetUser.getLastSeen()
        );

        if (targetUser.getId().equals(currentUserId)) {
            dto.setRelationshipStatus("SELF");
            return dto;
        }

        User currentUser = userRepository.findById(currentUserId).orElse(null);
        if (currentUser == null) {
            dto.setRelationshipStatus("NONE");
            return dto;
        }

        if (friendshipRepository.existsFriendshipBetween(currentUser, targetUser)) {
            dto.setRelationshipStatus("FRIENDS");
            return dto;
        }

        Optional<FriendRequest> pending = friendRequestRepository.findRequestBetweenUsers(currentUser, targetUser, RequestStatus.PENDING);
        if (pending.isPresent()) {
            FriendRequest req = pending.get();
            dto.setRequestId(req.getId());
            if (req.getSender().getId().equals(currentUserId)) {
                dto.setRelationshipStatus("PENDING_SENT");
            } else {
                dto.setRelationshipStatus("PENDING_RECEIVED");
            }
            return dto;
        }

        dto.setRelationshipStatus("NONE");
        return dto;
    }

    private FriendDto mapToFriendDto(Friendship friendship, Long currentUserId) {
        User friendUser = friendship.getOtherUser(currentUserId);
        UserSummaryDto summary = enrichWithRelationship(friendUser, currentUserId);

        boolean isOnline = friendUser.getLastSeen() != null &&
                friendUser.getLastSeen().isAfter(LocalDateTime.now().minusMinutes(5));

        User currentUserRef = userRepository.getReferenceById(currentUserId);
        long unreadCount = messageRepository.countUnreadMessagesBetween(friendUser, currentUserRef);

        return new FriendDto(friendship.getId(), summary, friendship.getCreatedAt(), isOnline, unreadCount);
    }

    private FriendRequestDto mapToRequestDto(FriendRequest request, Long currentUserId) {
        UserSummaryDto senderDto = enrichWithRelationship(request.getSender(), currentUserId);
        UserSummaryDto receiverDto = enrichWithRelationship(request.getReceiver(), currentUserId);
        return new FriendRequestDto(request.getId(), senderDto, receiverDto, request.getStatus(), request.getCreatedAt());
    }
}
