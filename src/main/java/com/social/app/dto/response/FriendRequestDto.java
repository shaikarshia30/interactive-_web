package com.social.app.dto.response;

import com.social.app.entity.RequestStatus;
import java.time.LocalDateTime;

public class FriendRequestDto {

    private Long id;
    private UserSummaryDto sender;
    private UserSummaryDto receiver;
    private RequestStatus status;
    private LocalDateTime createdAt;

    public FriendRequestDto() {
    }

    public FriendRequestDto(Long id, UserSummaryDto sender, UserSummaryDto receiver, RequestStatus status, LocalDateTime createdAt) {
        this.id = id;
        this.sender = sender;
        this.receiver = receiver;
        this.status = status;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public UserSummaryDto getSender() {
        return sender;
    }

    public void setSender(UserSummaryDto sender) {
        this.sender = sender;
    }

    public UserSummaryDto getReceiver() {
        return receiver;
    }

    public void setReceiver(UserSummaryDto receiver) {
        this.receiver = receiver;
    }

    public RequestStatus getStatus() {
        return status;
    }

    public void setStatus(RequestStatus status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
