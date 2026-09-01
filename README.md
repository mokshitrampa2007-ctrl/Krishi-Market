# 🌾 Krishi Market - Agricultural Marketplace

Krishi Market is a full-stack digital agricultural marketplace platform that connects farmers directly with consumers. It empowers farmers to list their fresh produce and enables customers to discover, order, and buy organic products directly from the source.

---

## 📱 Multi-Device & Cloud Ready

Krishi Market is configured to run smoothly across:
- 💻 **Laptops & Desktops** (Windows, macOS, Linux)
- 📱 **Mobile Phones & Smartphones** (iOS & Android)
- 📟 **Tablets & iPads**
- ☁️ **Cloud Production Deployments** (Render, Vercel, Netlify, Railway, Heroku, Docker, VPS, AWS)
- 🏠 **Local Area Network (LAN) / Wi-Fi** (instant multi-device testing at home/office)

---

## 🚀 Quick Start (Localhost & Wi-Fi LAN)

### 1. Install Dependencies
Run from the root project directory:
```bash
npm install
```

### 2. Configure Environment Variables
Create a `backend/.env` file (you can copy from `backend/.env.example`):
```env
PORT=5000
HOST=0.0.0.0
NODE_ENV=development
JWT_SECRET=krishi_market_super_secure_jwt_secret_key_2026
JWT_EXPIRE=30d
SUPABASE_URL=https://snzipcmxdbvsdwciuqjj.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_CzJG1LXlEnwr6L5_C6iFTw_YxrKRRq-
CORS_ORIGIN=*
```

### 3. Start the Application
From the root directory:
```bash
npm start
```
*(Or `npm run dev` for auto-reloading with nodemon)*

### 4. Open on Any Device
When started, the terminal prints your exact access URLs:
```
=================================================
🌾 Krishi Market Server running (Live DB)
🏠 Local:   http://localhost:5000
📱 Network: http://192.168.1.15:5000  <-- Open this on phone/tablet/other PCs
=================================================
```
- On your computer: Open `http://localhost:5000`
- On any mobile phone/tablet on the same Wi-Fi: Open the `http://<YOUR_IP>:5000` link.

---

## ☁️ Production Deployment Guide

Krishi Market supports two simple deployment patterns:

### Option A: Unified Full-Stack Cloud Deployment (Recommended - 1-Click)
Deploy both the Express backend and the HTML/CSS/JS frontend together as a single Web Service on platforms like **Render**, **Railway**, **Heroku**, or **Docker**.

#### Deploy to Render:
1. Push your repository to GitHub / GitLab.
2. In [Render Dashboard](https://dashboard.render.com/), click **New +** -> **Web Service**.
3. Select your repository.
4. Set:
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
5. Add Environment Variables:
   - `MONGO_URI`: Your MongoDB Atlas connection URI (`mongodb+srv://...`)
   - `JWT_SECRET`: Any long secure random string
   - `NODE_ENV`: `production`
6. Click **Deploy Web Service**!
   Your website and API will immediately be live on `https://your-app.onrender.com` with HTTPS, accessible by all devices worldwide!

---

### Option B: Decoupled Deployment (Frontend on Vercel/Netlify, Backend on Render/Railway)

1. **Deploy the Backend** to Render / Railway:
   - Note the backend URL, for example: `https://krishi-api.onrender.com`.
2. **Deploy the Frontend** to Vercel or Netlify:
   - Set the root directory or frontend directory.
   - The included `vercel.json` will automatically route traffic.
   - Alternatively, add this meta tag in `<head>` of your HTML files or set `window.KRISHI_BACKEND_URL`:
     ```html
     <meta name="backend-url" content="https://krishi-api.onrender.com">
     ```
   - In backend environment variables, set:
     ```env
     CORS_ORIGIN=https://your-frontend.vercel.app
     ```

---

### Option C: Docker Container Deployment
Build and run anywhere with Docker:
```bash
docker build -t krishi-market .
docker run -p 5000:5000 -e MONGO_URI="mongodb+srv://..." krishi-market
```

---

## 📁 Project Structure

```
krishi-market/
├── package.json         # Root package.json for cloud deployments
├── render.yaml          # Render cloud infrastructure blueprint
├── vercel.json          # Vercel configuration & rewrites
├── Dockerfile           # Multi-platform Docker container
├── frontend/            # Universal responsive frontend
│   ├── index.html       # Landing page (All screen sizes)
│   ├── login.html       # Authentication
│   ├── register.html    # User registration (Farmer/Customer)
│   ├── products.html    # Product marketplace & filters
│   ├── product-details.html # Product reviews & details
│   ├── checkout.html    # Orders & payment flow
│   ├── customer/        # Customer dashboard, cart, orders, wishlist
│   ├── farmer/          # Farmer dashboard, inventory, product management
│   ├── admin/           # Admin analytics, user & order management
│   ├── css/             # Responsive CSS & animations
│   └── js/              # Universal config.js & application logic
├── backend/             # Node.js Express REST API
│   ├── server.js        # Server entry point & static server
│   ├── config/          # Database connection
│   ├── controllers/     # Authentication, products, cart, orders, users
│   ├── models/          # Mongoose data schemas
│   ├── routes/          # API endpoints
│   ├── middleware/      # JWT authentication, role guards, file uploads
│   └── uploads/         # Uploaded produce image storage
└── README.md
```

---

## 🛠️ Tech Stack

- **Frontend**: HTML5, Vanilla CSS3 (Custom Responsive Design, Grid & Flexbox), Vanilla JavaScript (ES6+), Font Awesome, Google Fonts
- **Backend**: Node.js, Express.js, MongoDB, Mongoose, JWT (JSON Web Tokens), Multer, Bcrypt.js, CORS
- **DevOps**: Docker, Vercel, Render, Railway

---

## 📄 License

This project is licensed under the MIT License.