package com.social.app.service;

import com.social.app.dto.request.SendMessageRequest;
import com.social.app.dto.response.ConversationDto;
import com.social.app.dto.response.MessageDto;
import com.social.app.dto.response.UserSummaryDto;
import com.social.app.entity.Message;
import com.social.app.entity.NotificationType;
import com.social.app.entity.User;
import com.social.app.exception.BadRequestException;
import com.social.app.exception.ResourceNotFoundException;
import com.social.app.exception.UnauthorizedException;
import com.social.app.repository.MessageRepository;
import com.social.app.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class MessageService {

    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final FriendService friendService;
    private final NotificationService notificationService;

    public MessageService(MessageRepository messageRepository,
                          UserRepository userRepository,
                          FriendService friendService,
                          NotificationService notificationService) {
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
        this.friendService = friendService;
        this.notificationService = notificationService;
    }

    @Transactional
    public MessageDto sendMessage(SendMessageRequest request, User sender) {
        if (sender.getId().equals(request.getReceiverId())) {
            throw new BadRequestException("You cannot send messages to yourself");
        }

        User receiver = userRepository.findById(request.getReceiverId())
                .orElseThrow(() -> new ResourceNotFoundException("Recipient user not found with id: " + request.getReceiverId()));

        if (!friendService.areFriends(sender, receiver)) {
            throw new BadRequestException("You can only message users who are in your accepted friends list");
        }

        Message message = new Message(sender, receiver, request.getMessage().trim());
        Message saved = messageRepository.save(message);

        // Notify receiver of new message
        notificationService.createNotification(
                receiver,
                sender,
                NotificationType.NEW_MESSAGE,
                saved.getId(),
                "New message from " + sender.getName()
        );

        return mapToMessageDto(saved, sender.getId());
    }

    @Transactional
    public List<MessageDto> getConversation(Long friendId, User currentUser) {
        User friend = userRepository.findById(friendId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + friendId));

        if (!friendService.areFriends(currentUser, friend)) {
            throw new BadRequestException("You can only access conversations with accepted friends");
        }

        // Mark incoming messages as read
        messageRepository.markMessagesAsReadBetween(friend, currentUser);

        List<Message> messages = messageRepository.findConversationBetween(currentUser, friend);
        return messages.stream()
                .map(m -> mapToMessageDto(m, currentUser.getId()))
                .collect(Collectors.toList());
    }

    @Transactional
    public void markMessageAsRead(Long messageId, User currentUser) {
        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new ResourceNotFoundException("Message not found with id: " + messageId));

        if (!message.getReceiver().getId().equals(currentUser.getId())) {
            throw new UnauthorizedException("Only recipient can mark message as read");
        }

        message.setRead(true);
        messageRepository.save(message);
    }

    @Transactional
    public void markAllMessagesAsRead(Long friendId, User currentUser) {
        User friend = userRepository.findById(friendId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + friendId));

        messageRepository.markMessagesAsReadBetween(friend, currentUser);
    }

    @Transactional(readOnly = true)
    public List<ConversationDto> getConversations(User currentUser) {
        List<Message> latestMessages = messageRepository.findLatestMessagesPerConversation(currentUser);
        List<ConversationDto> result = new ArrayList<>();

        for (Message m : latestMessages) {
            User otherUser = m.getSender().getId().equals(currentUser.getId()) ? m.getReceiver() : m.getSender();
            // Check if still friends
            if (friendService.areFriends(currentUser, otherUser)) {
                UserSummaryDto userDto = friendService.enrichWithRelationship(otherUser, currentUser.getId());
                long unreadCount = messageRepository.countUnreadMessagesBetween(otherUser, currentUser);
                MessageDto lastMessageDto = mapToMessageDto(m, currentUser.getId());
                result.add(new ConversationDto(userDto, lastMessageDto, unreadCount));
            }
        }

        return result;
    }

    public MessageDto mapToMessageDto(Message m, Long currentUserId) {
        if (m == null) return null;
        MessageDto dto = new MessageDto();
        dto.setId(m.getId());
        dto.setSenderId(m.getSender().getId());
        dto.setSenderName(m.getSender().getName());
        dto.setSenderUsername(m.getSender().getUsername());
        dto.setSenderProfilePicture(m.getSender().getProfilePicture());

        dto.setReceiverId(m.getReceiver().getId());
        dto.setReceiverName(m.getReceiver().getName());

        dto.setContent(m.getContent());
        dto.setRead(m.isRead());
        dto.setCreatedAt(m.getCreatedAt());
        dto.setOutgoing(m.getSender().getId().equals(currentUserId));
        return dto;
    }
}
