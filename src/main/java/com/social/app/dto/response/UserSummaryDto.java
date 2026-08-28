package com.social.app.dto.response;

import java.time.LocalDateTime;

public class UserSummaryDto {

    private Long id;
    private String name;
    private String username;
    private String email;
    private String profilePicture;
    private String bio;
    private LocalDateTime lastSeen;
    private String relationshipStatus; // "SELF", "FRIENDS", "PENDING_SENT", "PENDING_RECEIVED", "NONE"
    private Long requestId; // For direct accept/reject/cancel actions

    public UserSummaryDto() {
    }

    public UserSummaryDto(Long id, String name, String username, String email, String profilePicture, String bio, LocalDateTime lastSeen) {
        this.id = id;
        this.name = name;
        this.username = username;
        this.email = email;
        this.profilePicture = profilePicture;
        this.bio = bio;
        this.lastSeen = lastSeen;
        this.relationshipStatus = "NONE";
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getProfilePicture() {
        return profilePicture;
    }

    public void setProfilePicture(String profilePicture) {
        this.profilePicture = profilePicture;
    }

    public String getBio() {
        return bio;
    }

    public void setBio(String bio) {
        this.bio = bio;
    }

    public LocalDateTime getLastSeen() {
        return lastSeen;
    }

    public void setLastSeen(LocalDateTime lastSeen) {
        this.lastSeen = lastSeen;
    }

    public String getRelationshipStatus() {
        return relationshipStatus;
    }

    public void setRelationshipStatus(String relationshipStatus) {
        this.relationshipStatus = relationshipStatus;
    }

    public Long getRequestId() {
        return requestId;
    }

    public void setRequestId(Long requestId) {
        this.requestId = requestId;
    }
}
