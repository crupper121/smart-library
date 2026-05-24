# 📚 Smart Library

> An AI-powered library management system that combines modern book circulation with personalized recommendations using collaborative filtering.

---

## ✨ Overview

**Smart Library** is a full-stack web application built for academic institutions and modern libraries.  
It helps manage books, users, borrowing history, and intelligent recommendations through a clean and responsive interface.

The system uses:

- ⚛️ **React + Vite** for the frontend
- 🚀 **Node.js + Express** for the backend API
- 🧠 **Python Machine Learning** for recommendation generation
- 🗄️ **MySQL** for persistent data storage

---

## 🖼️ Features

### 👤 User Management

- Student & admin authentication
- Role-based access control
- Secure login & registration

### 📖 Book Catalog

- Search and browse books
- Metadata support:
  - Author
  - Publication date
  - Cover image
  - ISBN

### 🔄 Borrowing System

- Borrow & return books
- Track reading history
- Manage circulation efficiently

### ⭐ Ratings & Reviews

- Users can rate borrowed books
- Ratings improve recommendation quality

### 🤖 AI Recommendations

- Personalized suggestions
- Collaborative filtering engine
- Similarity-based recommendation model

### 📱 Responsive UI

- Mobile-friendly interface
- Optimized for desktop, tablet, and phones

---

# 🏗️ Architecture

```text
Frontend (React)
       │
       ▼
Backend API (Node.js + Express)
       │
       ▼
MySQL Database
       │
       ▼
Python ML Recommendation Engine
```

---

# 🛠️ Tech Stack

| Layer            | Technology                  |
| ---------------- | --------------------------- |
| Frontend         | React + Vite                |
| Styling          | Tailwind CSS                |
| Backend          | Node.js + Express           |
| Database         | MySQL                       |
| Machine Learning | Python                      |
| ML Libraries     | scikit-learn, pandas, numpy |

---

# 📂 Project Structure

```bash
smart_library/
│
├── frontend/                     # React frontend
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── utils/
│   │   └── App.jsx
│   └── package.json
│
├── backend/                      # Express backend
│   ├── src/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── config/
│   │   └── server.js
│   ├── schema.sql
│   └── package.json
│
├── ml/                           # ML recommendation module
│   ├── recommendation.py
│   ├── train_model_csv_filtered.py
│   ├── item_similarity.pkl
│   ├── isbns.pkl
│   └── requirements.txt
│
├── books_data/
│   ├── books.csv
│   ├── ratings.csv
│   └── users.csv
│
└── README.md
```

---

# ⚡ Quick Start

## 1️⃣ Clone Repository

```bash
git clone https://github.com/your-username/smart-library.git
cd smart-library
```

---

## 2️⃣ Install Dependencies

### Frontend

```bash
cd frontend
npm install
```

### Backend

```bash
cd ../backend
npm install
```

### Machine Learning Module

```bash
cd ../ml
pip install -r requirements.txt
```

---

# 🗄️ Database Setup

```bash
mysql -u root -p < backend/schema.sql
```

### Import Sample Data

```bash
cd backend
npm run import-data
```

---

# 🧠 Train Recommendation Model

```bash
cd ml
python train_model_csv_filtered.py
```

---

# 🚀 Run the Application

### Start Backend

```bash
cd backend
npm start
```

### Start Frontend

```bash
cd frontend
npm run dev
```

---

# 🌐 Application URLs

| Service     | URL                   |
| ----------- | --------------------- |
| Frontend    | http://localhost:5174 |
| Backend API | http://localhost:5000 |

---

# 🔌 API Endpoints

## Authentication

```http
POST /api/auth/login
POST /api/auth/register
```

## Books

```http
GET /api/books
GET /api/books/:id
```

## Borrowing

```http
POST /api/borrow
GET /api/borrow/my
```

## Ratings

```http
POST /api/ratings
GET /api/ratings/:bookId
```

## Recommendations

```http
GET /api/recommend/:userId
```

---

# 🤖 How Recommendations Work

1. User rates books from reading history
2. Ratings are processed using collaborative filtering
3. Similarity matrix is generated
4. Recommendations are filtered against existing catalog
5. Personalized books are displayed to users

---

# 📸 Future Improvements

- 📚 E-book support
- 🔔 Email reminders for due dates
- 🌙 Dark mode
- 📈 Admin analytics dashboard
- ☁️ Cloud deployment support

---

# 🤝 Contributing

Contributions are welcome!

```bash
# Fork the repository
# Create a feature branch
git checkout -b feature-name

# Commit changes
git commit -m "Added new feature"

# Push branch
git push origin feature-name
```

---

# 📄 License

This project is provided for educational and institutional purposes.

---

# 💡 Author

Developed with ❤️ using React, Node.js, MySQL, and Machine Learning.
