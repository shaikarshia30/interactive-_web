package com.social.app.dto.response;

public class ConversationDto {

    private UserSummaryDto friend;
    private MessageDto lastMessage;
    private long unreadCount;

    public ConversationDto() {
    }

    public ConversationDto(UserSummaryDto friend, MessageDto lastMessage, long unreadCount) {
        this.friend = friend;
        this.lastMessage = lastMessage;
        this.unreadCount = unreadCount;
    }

    public UserSummaryDto getFriend() {
        return friend;
    }

    public void setFriend(UserSummaryDto friend) {
        this.friend = friend;
    }

    public MessageDto getLastMessage() {
        return lastMessage;
    }

    public void setLastMessage(MessageDto lastMessage) {
        this.lastMessage = lastMessage;
    }

    public long getUnreadCount() {
        return unreadCount;
    }

    public void setUnreadCount(long unreadCount) {
        this.unreadCount = unreadCount;
    }
}
