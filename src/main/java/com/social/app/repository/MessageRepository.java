package com.social.app.repository;

import com.social.app.entity.Message;
import com.social.app.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {

    @Query("SELECT m FROM Message m WHERE " +
           "(m.sender = :u1 AND m.receiver = :u2) OR " +
           "(m.sender = :u2 AND m.receiver = :u1) " +
           "ORDER BY m.createdAt ASC")
    List<Message> findConversationBetween(@Param("u1") User u1, @Param("u2") User u2);

    @Query("SELECT COUNT(m) FROM Message m WHERE m.sender = :sender AND m.receiver = :receiver AND m.isRead = false")
    long countUnreadMessagesBetween(@Param("sender") User sender, @Param("receiver") User receiver);

    @Query("SELECT COUNT(m) FROM Message m WHERE m.receiver = :receiver AND m.isRead = false")
    long countTotalUnreadMessagesForUser(@Param("receiver") User receiver);

    @Modifying
    @Query("UPDATE Message m SET m.isRead = true WHERE m.sender = :sender AND m.receiver = :receiver AND m.isRead = false")
    int markMessagesAsReadBetween(@Param("sender") User sender, @Param("receiver") User receiver);

    @Query("SELECT m FROM Message m WHERE m.id IN (" +
           "  SELECT MAX(m2.id) FROM Message m2 WHERE m2.sender = :user OR m2.receiver = :user GROUP BY " +
           "  CASE WHEN m2.sender = :user THEN m2.receiver.id ELSE m2.sender.id END" +
           ") ORDER BY m.createdAt DESC")
    List<Message> findLatestMessagesPerConversation(@Param("user") User user);
}
