package com.social.app.dto.response;

import java.time.LocalDateTime;

public class FriendDto {

    private Long friendshipId;
    private UserSummaryDto friend;
    private LocalDateTime friendsSince;
    private boolean isOnline;
    private long unreadMessagesCount;

    public FriendDto() {
    }

    public FriendDto(Long friendshipId, UserSummaryDto friend, LocalDateTime friendsSince, boolean isOnline, long unreadMessagesCount) {
        this.friendshipId = friendshipId;
        this.friend = friend;
        this.friendsSince = friendsSince;
        this.isOnline = isOnline;
        this.unreadMessagesCount = unreadMessagesCount;
    }

    public Long getFriendshipId() {
        return friendshipId;
    }

    public void setFriendshipId(Long friendshipId) {
        this.friendshipId = friendshipId;
    }

    public UserSummaryDto getFriend() {
        return friend;
    }

    public void setFriend(UserSummaryDto friend) {
        this.friend = friend;
    }

    public LocalDateTime getFriendsSince() {
        return friendsSince;
    }

    public void setFriendsSince(LocalDateTime friendsSince) {
        this.friendsSince = friendsSince;
    }

    public boolean isOnline() {
        return isOnline;
    }

    public void setOnline(boolean online) {
        isOnline = online;
    }

    public long getUnreadMessagesCount() {
        return unreadMessagesCount;
    }

    public void setUnreadMessagesCount(long unreadMessagesCount) {
        this.unreadMessagesCount = unreadMessagesCount;
    }
}
