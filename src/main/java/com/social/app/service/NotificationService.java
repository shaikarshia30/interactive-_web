package com.social.app.service;

import com.social.app.dto.response.NotificationDto;
import com.social.app.entity.Notification;
import com.social.app.entity.NotificationType;
import com.social.app.entity.User;
import com.social.app.exception.ResourceNotFoundException;
import com.social.app.exception.UnauthorizedException;
import com.social.app.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional
    public Notification createNotification(User recipient, User actor, NotificationType type, Long referenceId, String content) {
        if (recipient.getId().equals(actor.getId())) {
            return null; // Don't notify self
        }
        Notification notification = new Notification(recipient, actor, type, referenceId, content);
        return notificationRepository.save(notification);
    }

    @Transactional(readOnly = true)
    public List<NotificationDto> getUserNotifications(User user) {
        return notificationRepository.findByUserOrderByCreatedAtDesc(user)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(User user) {
        return notificationRepository.countByUserAndIsReadFalse(user);
    }

    @Transactional
    public void markAsRead(Long notificationId, User user) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));

        if (!notification.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("Not authorized to update this notification");
        }

        notification.setRead(true);
        notificationRepository.save(notification);
    }

    @Transactional
    public void markAllAsRead(User user) {
        notificationRepository.markAllAsReadForUser(user);
    }

    public NotificationDto mapToDto(Notification n) {
        if (n == null) return null;
        NotificationDto dto = new NotificationDto();
        dto.setId(n.getId());
        if (n.getActor() != null) {
            dto.setActorId(n.getActor().getId());
            dto.setActorName(n.getActor().getName());
            dto.setActorUsername(n.getActor().getUsername());
            dto.setActorProfilePicture(n.getActor().getProfilePicture());
        }
        dto.setType(n.getType());
        dto.setReferenceId(n.getReferenceId());
        dto.setContent(n.getContent());
        dto.setRead(n.isRead());
        dto.setCreatedAt(n.getCreatedAt());
        return dto;
    }
}
