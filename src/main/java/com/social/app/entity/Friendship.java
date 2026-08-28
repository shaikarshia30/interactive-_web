package com.social.app.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "friendships", uniqueConstraints = {
    @UniqueConstraint(name = "uk_friendship_pair", columnNames = {"user1_id", "user2_id"})
}, indexes = {
    @Index(name = "idx_friendship_user1", columnList = "user1_id"),
    @Index(name = "idx_friendship_user2", columnList = "user2_id")
})
public class Friendship {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "user1_id", nullable = false)
    private User user1;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "user2_id", nullable = false)
    private User user2;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public Friendship() {
    }

    public Friendship(User u1, User u2) {
        // Enforce canonical ordering u1.id < u2.id
        if (u1.getId() != null && u2.getId() != null && u1.getId() > u2.getId()) {
            this.user1 = u2;
            this.user2 = u1;
        } else {
            this.user1 = u1;
            this.user2 = u2;
        }
    }

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public User getUser1() {
        return user1;
    }

    public void setUser1(User user1) {
        this.user1 = user1;
    }

    public User getUser2() {
        return user2;
    }

    public void setUser2(User user2) {
        this.user2 = user2;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public User getOtherUser(Long currentUserId) {
        if (user1 != null && user1.getId().equals(currentUserId)) {
            return user2;
        }
        return user1;
    }
}
