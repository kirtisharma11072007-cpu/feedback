# Feedback Management System

## System Requirements
- Node.js v14 or higher
- MongoDB v4.4 or higher
- npm v6 or higher
- Git (for cloning repository)
- Modern web browser (Chrome, Firefox, Edge)

## Initial Setup Steps

1. Clone the repository
```bash
git clone <repository-url>
cd Feedback
```

2. Install dependencies for both frontend and backend:
```bash
cd frontend
npm install
cd ../backend
npm install
```

3. Create .env files:

Backend (.env):
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/feedback
JWT_SECRET=your_jwt_secret
REFRESH_TOKEN_SECRET=your_refresh_token_secret
NODE_ENV=development
```

Frontend (.env):
```env
VITE_API_URL=http://localhost:5000/api
```

## Database Setup

### 1. MongoDB Installation & Setup
1. Install MongoDB Community Edition
2. Start MongoDB service
3. Create database:
```bash
mongosh
use feedback
```

### 2. Required Collections Setup Order

1. **Designations** (Required first)
```javascript
db.designations.insertMany([
  { 
    name: "Admin", 
    is_deleted: false,
    metadata: {
      created: {
        by: "system",
        at: new Date(),
        from: "initial_setup"
      }
    }
  },
  { 
    name: "Faculty", 
    is_deleted: false,
    metadata: {
      created: {
        by: "system",
        at: new Date(),
        from: "initial_setup"
      }
    }
  },
  { 
    name: "Student", 
    is_deleted: false,
    metadata: {
      created: {
        by: "system",
        at: new Date(),
        from: "initial_setup"
      }
    }
  }
])
```

2. **Institution** (Required for system settings)
```javascript
db.institutions.insertOne({
  college_name: "Your College Name",
  college_abbr: "YCN",
  college_code: "123",
  college_address: "Your Address",
  society_name: "Society Name",
  email: "college@example.com",
  website: "www.college.com",
  phone_number: "1234567890",
  help_desk: "help@college.com",
  logo_path: "/assets/custom/logo.jpg",
  marks_statement: {
    college_name: "Your College Name",
    society_name: "Society Name",
    full_address: "Complete Address",
    short_address: "Short Address"
  },
  hall_ticket: {
    college_name: "Your College Name",
    society_name: "Society Name",
    full_address: "Complete Address",
    short_address: "Short Address"
  },
  welcome_page: {
    college_name: "Your College Name",
    society_name: "Society Name",
    full_address: "Complete Address",
    short_address: "Short Address"
  },
  is_deleted: false,
  metadata: {
    created: {
      by: "system",
      at: new Date(),
      from: "initial_setup"
    }
  }
})
```

3. **Academic Structure Setup**
```javascript
// Branch
db.branches.insertOne({
  name: "Computer Science",
  code: "CSE",
  is_deleted: false
})

// Year
db.years.insertOne({
  name: "First Year",
  code: "FY",
  is_deleted: false
})

// Division
db.divisions.insertOne({
  name: "Division A",
  code: "A",
  is_deleted: false
})
```

### 3. Create Initial Admin Account

Using API endpoint:
```http
POST http://localhost:5000/api/faculty
Content-Type: application/json

{
  "fullName": "Admin User",
  "email": "admin@college.com",
  "mobileNumber": "9100000000",
  "password": "admin123",
  "designation_id": "<ADMIN_DESIGNATION_ID>"
}
```

### 4. System Configuration Steps

1. **Subject Setup**
```javascript
db.subjects.insertOne({
  name: "Mathematics",
  subject_code: "MATH101",
  type: "main",
  category: "theory",
  part: "A",
  is_deleted: false
})
```

2. **Faculty Registration**
```http
POST http://localhost:5000/api/faculty
Content-Type: application/json

{
  "fullName": "Faculty Name",
  "email": "faculty@college.com",
  "mobileNumber": "9100000001",
  "password": "faculty123",
  "designation_id": "<FACULTY_DESIGNATION_ID>"
}
```

3. **Batch Creation** (for labs/practicals)
```javascript
db.batches.insertOne({
  name: "Batch 1",
  code: "B1",
  capacity: 30,
  is_deleted: false
})
```

4. **Subject Allocation**
```javascript
db.allocations.insertOne({
  subject_id: "<SUBJECT_ID>",
  faculty_ids: ["<FACULTY_ID>"],
  branch_id: "<BRANCH_ID>",
  year_id: "<YEAR_ID>",
  division_id: "<DIVISION_ID>",
  batch_id: "<BATCH_ID>",
  is_deleted: false
})
```

5. **Questions Bank Setup**
```javascript
db.questions.insertOne({
  question_text: "How would you rate the teaching quality?",
  is_deleted: false
})
```

6. **Exam Categories Setup**
```javascript
db.examcategories.insertOne({
  category: "Internal Assessment",
  code: "IA1",
  type: "Internal",
  is_deleted: false
})
```

## Application Structure

### Backend Structure
```
backend/
├── config/         # Database & other configurations
├── controller/     # Business logic
├── middleware/     # Authentication & validation
├── models/        # Database schemas
├── routes/        # API routes
└── utils/         # Helper functions
```

### Frontend Structure
```
frontend/
├── public/        # Static files
├── src/
│   ├── components/  # Reusable components
│   ├── views/       # Page components
│   ├── utils/       # Helper functions
│   └── context/     # React context
└── assets/        # Images, fonts, etc.
```

## Running the Application

1. Start MongoDB:
```bash
mongod
```

2. Start backend:
```bash
cd backend
npm start
```

3. Start frontend:
```bash
cd frontend
npm run dev
```

4. Default ports:
- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- MongoDB: mongodb://localhost:27017

## Security Considerations

1. Password Requirements:
   - Minimum 6 characters
   - Maximum 12 characters
   - Must not contain spaces

2. File Upload Restrictions:
   - Maximum size: 5MB
   - Allowed types: Excel (.xlsx, .xls)
   - Validation for file contents

3. API Security:
   - JWT token required for all protected routes
   - CORS configured for specific origins
   - Rate limiting implemented
   - Request validation middleware

## Troubleshooting

1. **Database Connection Issues**
```bash
# Check MongoDB status
mongo --eval "db.serverStatus()"

# Check connection string
echo $MONGO_URI
```

2. **Token Issues**
```bash
# Clear stored tokens
localStorage.removeItem('token')
```

3. **Permission Issues**
- Verify user role in database
- Check designation_id assignment
- Validate JWT token payload

## Maintenance Tasks

1. Database Backup:
```bash
mongodump --db feedback --out /backup/$(date +%Y%m%d)
```

2. Log Rotation:
```bash
# Configure log rotation
logrotate /etc/logrotate.d/feedback
```

3. Cache Clearing:
```bash
# Clear MongoDB cache
db.runCommand( { compact: "collection_name" } )
```

4. Performance Monitoring:
```bash
# Monitor MongoDB
mongostat

# Monitor Node process
pm2 monit
```
