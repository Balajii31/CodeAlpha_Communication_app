# MongoDB Setup Guide

This guide will help you set up MongoDB for your Communication App. Choose the option that best fits your needs.

## Option 1: MongoDB Atlas (Cloud) - **RECOMMENDED**

MongoDB Atlas is a cloud-hosted MongoDB service that's free to start and perfect for development and production.

### Steps:

1. **Create MongoDB Atlas Account**
   - Go to [MongoDB Atlas](https://www.mongodb.com/atlas)
   - Sign up for a free account

2. **Create a Cluster**
   - Click "Create a New Cluster"
   - Choose the **FREE** M0 tier
   - Select a cloud provider and region close to you
   - Click "Create Cluster" (takes 1-3 minutes)

3. **Create Database User**
   - Go to "Database Access" in the left sidebar
   - Click "Add New Database User"
   - Choose "Password" authentication
   - Create a username and strong password
   - Set user privileges to "Read and write to any database"
   - Click "Add User"

4. **Whitelist IP Address**
   - Go to "Network Access" in the left sidebar
   - Click "Add IP Address"
   - Click "Allow Access from Anywhere" (for development)
   - Or add your specific IP address for better security
   - Click "Confirm"

5. **Get Connection String**
   - Go to "Clusters" and click "Connect" on your cluster
   - Choose "Connect your application"
   - Copy the connection string
   - Replace `<password>` with your database user password
   - Replace `<dbname>` with `communication_app`

6. **Update Your .env File**
   ```env
   MONGODB_URI=mongodb+srv://yourusername:yourpassword@cluster0.xxxxx.mongodb.net/communication_app?retryWrites=true&w=majority
   ```

---

## Option 2: Local MongoDB Installation

### Windows:

1. **Download MongoDB**
   - Go to [MongoDB Download Center](https://www.mongodb.com/try/download/community)
   - Download MongoDB Community Server for Windows
   - Run the installer and follow the setup wizard

2. **Start MongoDB Service**
   - MongoDB should start automatically as a Windows service
   - Or manually start it from Services (services.msc)

3. **Verify Installation**
   ```bash
   mongosh
   ```

4. **Update Your .env File**
   ```env
   MONGODB_URI=mongodb://localhost:27017/communication_app
   ```

### macOS:

1. **Install using Homebrew**
   ```bash
   brew tap mongodb/brew
   brew install mongodb-community
   ```

2. **Start MongoDB**
   ```bash
   brew services start mongodb/brew/mongodb-community
   ```

3. **Update Your .env File**
   ```env
   MONGODB_URI=mongodb://localhost:27017/communication_app
   ```

### Linux (Ubuntu/Debian):

1. **Import MongoDB GPG Key**
   ```bash
   wget -qO - https://www.mongodb.org/static/pgp/server-7.0.asc | sudo apt-key add -
   ```

2. **Add MongoDB Repository**
   ```bash
   echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
   ```

3. **Install MongoDB**
   ```bash
   sudo apt-get update
   sudo apt-get install -y mongodb-org
   ```

4. **Start MongoDB**
   ```bash
   sudo systemctl start mongod
   sudo systemctl enable mongod
   ```

5. **Update Your .env File**
   ```env
   MONGODB_URI=mongodb://localhost:27017/communication_app
   ```

---

## Option 3: Docker MongoDB

If you have Docker installed, this is a quick way to get MongoDB running.

1. **Run MongoDB Container**
   ```bash
   docker run -d \
     --name mongodb \
     -p 27017:27017 \
     -e MONGO_INITDB_ROOT_USERNAME=admin \
     -e MONGO_INITDB_ROOT_PASSWORD=password123 \
     -v mongodb_data:/data/db \
     mongo:latest
   ```

2. **Update Your .env File**
   ```env
   MONGODB_URI=mongodb://admin:password123@localhost:27017/communication_app?authSource=admin
   ```

---

## Testing Your Connection

After setting up MongoDB, test your connection:

1. **Copy your .env.example to .env**
   ```bash
   cp backend/.env.example backend/.env
   ```

2. **Update the MONGODB_URI in backend/.env** with your connection string

3. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   ```

4. **Test the connection**
   ```bash
   npm run dev
   ```

   You should see:
   ```
   🚀 Server running on port 5000
   📦 MongoDB Connected: <your-connection-details>
   ```

---

## Troubleshooting

### Common Issues:

1. **Connection Timeout**
   - Check if MongoDB service is running
   - Verify IP whitelist in Atlas
   - Check firewall settings

2. **Authentication Failed**
   - Verify username and password
   - Check if user has proper permissions
   - Ensure correct database name

3. **Network Error**
   - Check internet connection for Atlas
   - Verify port 27017 is not blocked
   - Try different network

### Getting Help:

- Check MongoDB logs for detailed error messages
- Verify connection string format
- Test connection using MongoDB Compass (GUI tool)

---

## Security Best Practices

1. **Use Strong Passwords**: Create complex passwords for database users
2. **Limit IP Access**: Only whitelist necessary IP addresses
3. **Use Environment Variables**: Never commit connection strings to version control
4. **Regular Backups**: Set up automated backups for production data
5. **Monitor Access**: Enable MongoDB logging and monitoring

---

## Next Steps

Once MongoDB is connected:
1. Start your backend server: `npm run dev`
2. The app will automatically create the necessary collections
3. You can view your data using MongoDB Compass or Atlas web interface
4. Test user registration and login functionality
