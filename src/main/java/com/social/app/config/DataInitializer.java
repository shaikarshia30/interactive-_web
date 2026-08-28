package com.social.app.config;

import com.social.app.entity.*;
import com.social.app.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;

@Configuration
public class DataInitializer {

    private static final Logger logger = LoggerFactory.getLogger(DataInitializer.class);

    @Bean
    public CommandLineRunner initData(UserRepository userRepository,
                                      FriendshipRepository friendshipRepository,
                                      FriendRequestRepository friendRequestRepository,
                                      MessageRepository messageRepository,
                                      NotificationRepository notificationRepository,
                                      PasswordEncoder passwordEncoder) {
        return args -> {
            if (userRepository.count() == 0) {
                logger.info("Database is empty. Seeding initial demo users and interactions...");

                String defaultPassword = passwordEncoder.encode("password123");

                // User 1: Ahmed Khan
                User ahmed = new User();
                ahmed.setName("Ahmed Khan");
                ahmed.setUsername("ahmed");
                ahmed.setEmail("ahmed@example.com");
                ahmed.setPassword(defaultPassword);
                ahmed.setBio("Software Engineer passionate about Java & distributed systems.");
                ahmed.setCreatedAt(LocalDateTime.now().minusDays(15));
                ahmed.setLastSeen(LocalDateTime.now());
                ahmed = userRepository.save(ahmed);

                // User 2: Sara Ali
                User sara = new User();
                sara.setName("Sara Ali");
                sara.setUsername("sara");
                sara.setEmail("sara@example.com");
                sara.setPassword(defaultPassword);
                sara.setBio("UI/UX Designer and Web Developer. Let's create cool stuff!");
                sara.setCreatedAt(LocalDateTime.now().minusDays(10));
                sara.setLastSeen(LocalDateTime.now().minusMinutes(2));
                sara = userRepository.save(sara);

                // User 3: John Doe
                User john = new User();
                john.setName("John Doe");
                john.setUsername("johndoe");
                john.setEmail("john@example.com");
                john.setPassword(defaultPassword);
                john.setBio("Tech enthusiast, coffee lover, and avid reader.");
                john.setCreatedAt(LocalDateTime.now().minusDays(5));
                john.setLastSeen(LocalDateTime.now().minusHours(1));
                john = userRepository.save(john);

                // User 4: Emma Watson
                User emma = new User();
                emma.setName("Emma Watson");
                emma.setUsername("emma_w");
                emma.setEmail("emma@example.com");
                emma.setPassword(defaultPassword);
                emma.setBio("Exploring cloud computing and full-stack development.");
                emma.setCreatedAt(LocalDateTime.now().minusDays(2));
                emma.setLastSeen(LocalDateTime.now().minusHours(4));
                emma = userRepository.save(emma);

                // Initial Friendship between Ahmed and Sara
                Friendship friendship = new Friendship(ahmed, sara);
                friendshipRepository.save(friendship);

                // Initial conversation between Ahmed and Sara
                Message msg1 = new Message(sara, ahmed, "Hey Ahmed! Welcome to ConnectHub! 👋");
                msg1.setCreatedAt(LocalDateTime.now().minusHours(2));
                msg1.setRead(true);
                messageRepository.save(msg1);

                Message msg2 = new Message(ahmed, sara, "Hey Sara! Thanks! The application looks great! 🚀");
                msg2.setCreatedAt(LocalDateTime.now().minusHours(1).minusMinutes(45));
                msg2.setRead(true);
                messageRepository.save(msg2);

                Message msg3 = new Message(sara, ahmed, "Feel free to check out the new features.");
                msg3.setCreatedAt(LocalDateTime.now().minusMinutes(20));
                msg3.setRead(false);
                messageRepository.save(msg3);

                // Initial Pending Request from John to Ahmed
                FriendRequest req1 = new FriendRequest(john, ahmed);
                req1.setCreatedAt(LocalDateTime.now().minusHours(3));
                friendRequestRepository.save(req1);

                // Initial Notification for Ahmed from John
                Notification notif1 = new Notification(
                        ahmed,
                        john,
                        NotificationType.FRIEND_REQUEST,
                        req1.getId(),
                        "John Doe sent you a friend request."
                );
                notif1.setCreatedAt(LocalDateTime.now().minusHours(3));
                notificationRepository.save(notif1);

                // Initial Notification for Ahmed from Sara
                Notification notif2 = new Notification(
                        ahmed,
                        sara,
                        NotificationType.NEW_MESSAGE,
                        msg3.getId(),
                        "New message from Sara Ali"
                );
                notif2.setCreatedAt(LocalDateTime.now().minusMinutes(20));
                notificationRepository.save(notif2);

                logger.info("Demo data successfully seeded. Demo users: [ahmed, sara, johndoe, emma_w] with password 'password123'.");
            }
        };
    }
}
