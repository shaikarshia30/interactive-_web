# 🚀 ConnectHub - Complete Deployment Guide

This guide covers step-by-step instructions to deploy the **ConnectHub** application to production across multiple platforms.

---

## 📑 Table of Contents
1. [Option 1: Docker & Docker Compose (Recommended for VPS / Cloud VMs)](#option-1-docker--docker-compose-recommended)
2. [Option 2: Cloud PaaS (Render.com / Railway.app)](#option-2-cloud-paas-render--railway)
3. [Option 3: Linux VPS with Systemd & Nginx Reverse Proxy](#option-3-linux-vps-with-systemd--nginx)
4. [Environment Variables Reference](#environment-variables-reference)

---

## Option 1: Docker & Docker Compose (Recommended)

This is the fastest and most reliable deployment method for any Cloud Virtual Machine (AWS EC2, DigitalOcean Droplet, Linode, Hetzner, GCP Compute Engine).

### Prerequisites
- Install [Docker](https://docs.docker.com/engine/install/) & [Docker Compose](https://docs.docker.com/compose/install/).

### Steps:
1. **Clone the repository on your server**:
   ```bash
   git clone <your-repository-url>
   cd EJC_new
   ```

2. **Start both MySQL and the Spring Boot App**:
   ```bash
   docker compose up --build -d
   ```

3. **Check Running Containers**:
   ```bash
   docker compose ps
   ```

4. **View Application Logs**:
   ```bash
   docker compose logs -f app
   ```

5. **Access Application**:
   Open `http://<your-server-ip>:8080/` in your browser.

---

## Option 2: Cloud PaaS (Render / Railway)

If you don't want to manage servers or install Docker manually, you can use modern cloud platforms like **Render.com** or **Railway.app**.

### Deploying to Render.com:

1. **Push Code to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit of ConnectHub"
   git remote add origin https://github.com/<your-username>/connecthub.git
   git push -u origin main
   ```

2. **Create MySQL Database on Render**:
   - Go to [dashboard.render.com](https://dashboard.render.com/) $\rightarrow$ Click **New +** $\rightarrow$ Select **MySQL**.
   - Note the **Internal Database URL**, **User**, and **Password**.

3. **Create Web Service on Render**:
   - Click **New +** $\rightarrow$ Select **Web Service**.
   - Connect your GitHub repository.
   - Choose **Docker** as the Runtime (it will automatically use the included `Dockerfile`).
   - Add the following **Environment Variables**:
     | Variable | Value |
     |---|---|
     | `SPRING_DATASOURCE_URL` | `jdbc:mysql://<host>:<port>/<dbname>?useSSL=true` |
     | `SPRING_DATASOURCE_USERNAME` | `<db_user>` |
     | `SPRING_DATASOURCE_PASSWORD` | `<db_password>` |
     | `APP_JWT_SECRET` | `<64-character-hex-secret-key>` |
   - Click **Create Web Service**.

4. Render will build the Docker container and provide a live `https://<your-app>.onrender.com` URL with free SSL/HTTPS!

---

## Option 3: Linux VPS with Systemd & Nginx

For full control on an Ubuntu 22.04/24.04 server:

### 1. Install Java 21 & MySQL on Ubuntu
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install openjdk-21-jdk mysql-server nginx certbot python3-certbot-nginx maven -y
```

### 2. Configure MySQL Database
```bash
sudo mysql
```
Inside MySQL prompt:
```sql
CREATE DATABASE social_network_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'social_user'@'localhost' IDENTIFIED BY 'StrongPassword123!';
GRANT ALL PRIVILEGES ON social_network_db.* TO 'social_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### 3. Build JAR File
```bash
cd /var/www/connecthub
mvn clean package -DskipTests
```

### 4. Create a Systemd Service (`/etc/systemd/system/connecthub.service`)
```ini
[Unit]
Description=ConnectHub Spring Boot Application
After=syslog.target network.target mysql.service

[Service]
User=ubuntu
WorkingDirectory=/var/www/connecthub
ExecStart=/usr/bin/java -jar /var/www/connecthub/target/social-app-1.0.0.jar
Environment="SPRING_DATASOURCE_URL=jdbc:mysql://localhost:3306/social_network_db?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true"
Environment="SPRING_DATASOURCE_USERNAME=social_user"
Environment="SPRING_DATASOURCE_PASSWORD=StrongPassword123!"
Environment="PORT=8080"
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Enable and start the service:
```bash
sudo systemctl daemon-reload
sudo systemctl enable connecthub
sudo systemctl start connecthub
sudo systemctl status connecthub
```

### 5. Setup Nginx Reverse Proxy (`/etc/nginx/sites-available/connecthub`)
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable the site and obtain free SSL:
```bash
sudo ln -s /etc/nginx/sites-available/connecthub /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

---

## ⚙️ Environment Variables Reference

| Variable Name | Default Value | Description |
|---|---|---|
| `PORT` | `8080` | The HTTP port the Spring Boot server listens on |
| `SPRING_DATASOURCE_URL` | `jdbc:mysql://localhost:3306/social_network_db...` | JDBC URL for MySQL database connection |
| `SPRING_DATASOURCE_USERNAME` | `root` | MySQL database username |
| `SPRING_DATASOURCE_PASSWORD` | `123456` | MySQL database password |
| `APP_JWT_SECRET` | `404E63526655...` | 256-bit secret key used to sign JWT authentication tokens |
| `APP_JWT_EXPIRATION_MS` | `86400000` (24 hours) | Token validity duration in milliseconds |
