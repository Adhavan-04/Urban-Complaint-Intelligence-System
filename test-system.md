# 🧪 System Testing Guide

## ✅ Step-by-Step Testing Checklist

### 1️⃣ Backend Health Check
```bash
# Open browser or use curl
curl http://localhost:5000/health

# Expected response:
{
  "status": "healthy",
  "timestamp": "2024-01-15T...",
  "environment": "development"
}
```

### 2️⃣ AI Service Health Check (if running)
```bash
curl http://localhost:8000/health

# Expected response:
{
  "status": "healthy",
  "models_loaded": false  # false is OK - rule-based works
}
```

### 3️⃣ Frontend Access
Open browser: http://localhost:3000

**You should see the Login Page!**

---

## 🔐 Test User Accounts

### Admin Account
- **Email**: admin@example.com
- **Password**: password
- **Capabilities**: Full access, analytics, user management

### Department Account (if created)
- **Email**: pwd@example.com  
- **Password**: admin123
- **Capabilities**: Update status, view assigned complaints

### Citizen Account (if created)
- **Email**: citizen@example.com
- **Password**: admin123
- **Capabilities**: Submit complaints, upvote, comment

---

## 📝 Complete Workflow Test

### Test 1: Login as Admin
1. Go to http://localhost:3000/login
2. Enter: admin@example.com / password
3. Click "Sign In"
4. ✅ Should redirect to Dashboard with statistics

### Test 2: View Dashboard
1. Check if dashboard shows:
   - Total Complaints: 0 (initially)
   - Pending: 0
   - Resolved: 0
   - Critical: 0
2. ✅ Dashboard should load without errors

### Test 3: Create a Complaint
1. Click "Complaints" in sidebar
2. Click "New Complaint" button
3. Fill in the form:
   - **Title**: "Broken water pipe flooding Main Street"
   - **Description**: "There is a major water leak on Main Street causing severe flooding and traffic issues. This has been ongoing for 2 days and needs immediate attention."
   - **Category**: Utilities
   - **Address**: "123 Main Street, RS Puram"
   - **Ward**: "Ward 42"
   - **District**: "Coimbatore"
4. Click "Submit Complaint"
5. ✅ Should see success message and redirect to complaints list

### Test 4: Check AI Prediction
1. Click on the newly created complaint
2. Scroll down to "AI Analysis" section
3. ✅ Should show:
   - Predicted Severity: high or critical
   - Confidence: 70-85%
   - Keywords: water, pipe, flooding, street, etc.
   - Priority Score: 60-80

### Test 5: Upvote Complaint
1. On complaint details page
2. Click "Upvote" button
3. ✅ Button should change to "Upvoted (1)"

### Test 6: Add Comment
1. Scroll to comments section
2. Type: "This is affecting daily traffic badly!"
3. Click "Post Comment"
4. ✅ Comment should appear immediately

### Test 7: Update Status (Admin Only)
1. In "Update Status" section
2. Select: "In Progress"
3. Add note: "Department has been notified"
4. Click "Update Status"
5. ✅ Status badge should change to "In Progress"
6. ✅ Timeline should show the update

### Test 8: View Updated Dashboard
1. Click "Dashboard" in sidebar
2. ✅ Should now show:
   - Total Complaints: 1
   - In Progress: 1
   - Priority score visible

### Test 9: Test Different Severities
Create more complaints to test AI:

**Critical Severity Test:**
- Title: "Building collapse danger - immediate evacuation needed"
- Description: "Major structural cracks in apartment building. Wall showing signs of collapse. Emergency situation."
- Category: Safety
- ✅ Should predict: severity="critical", priority > 80

**Low Severity Test:**
- Title: "Small pothole on side street"
- Description: "Minor pothole on quiet residential street. Not causing major issues."
- Category: Infrastructure
- ✅ Should predict: severity="low", priority < 40

### Test 10: Logout and Register New User
1. Click user menu → Logout
2. Click "Sign up" link
3. Register as:
   - Name: Test Citizen
   - Email: test@example.com
   - Phone: 9999999999
   - Password: test123
4. ✅ Should login automatically and see dashboard

---

## 🐛 Common Issues & Solutions

### Issue: "Cannot POST /api/auth/login"
**Solution**: Backend is not running. Start it:
```bash
cd backend
npm run dev
```

### Issue: "Network Error" in frontend
**Solution**: Check CORS settings in backend/.env:
```env
CORS_ORIGIN=http://localhost:3000
```

### Issue: AI predictions always "medium"
**Solution**: This is normal! The rule-based fallback works. To get better predictions:
```bash
cd ai-service
python -m app.training.train_model
# Then restart AI service
```

### Issue: MongoDB connection error
**Solution**: 
```bash
# Check if MongoDB is running
mongosh

# If not, start it:
net start MongoDB
# Or
mongod
```

### Issue: Can't create admin user in MongoDB
**Solution**: Use MongoDB Compass (GUI):
1. Download from mongodb.com
2. Connect to localhost:27017
3. Browse to urban-complaints > users
4. Insert document manually

---

## 📊 Expected Results Summary

After completing all tests, you should have:

- ✅ 3+ complaints with different severities
- ✅ AI predictions working (or rule-based fallback)
- ✅ Upvotes and comments functional
- ✅ Status updates working
- ✅ Dashboard showing correct statistics
- ✅ Priority scores calculated automatically
- ✅ Timeline tracking all changes

---

## 🎯 Performance Checks

### Backend Response Times
- Health check: < 50ms
- Login: < 200ms
- Create complaint: < 500ms (includes AI prediction)
- Get complaints: < 300ms

### Frontend Load Times
- Initial load: < 2s
- Page transitions: < 100ms
- API calls with loading states visible

---

## 📸 Screenshot Checklist

Take screenshots of:
1. ✅ Login page
2. ✅ Dashboard with statistics
3. ✅ Complaints list with filters
4. ✅ Complaint details with AI prediction
5. ✅ New complaint form
6. ✅ Profile page

---

## 🎉 Success Criteria

Your system is working correctly if:
- ✅ All 3 services start without errors
- ✅ You can login as admin
- ✅ Dashboard loads with stats
- ✅ You can create complaints
- ✅ AI predicts severity (or fallback works)
- ✅ Priority scores are calculated
- ✅ Upvotes and comments work
- ✅ Status updates work for admin/department
- ✅ Profile page shows user info

---

## 🚀 Next Steps After Testing

1. **Add Sample Data**: Create 10-15 diverse complaints
2. **Test Different Roles**: Create department users and test assignment
3. **Customize**: Modify colors, add your city's wards
4. **Train AI Model**: Use your real complaint data
5. **Deploy**: Consider deployment to cloud (Heroku, AWS, etc.)

Happy Testing! 🎊
