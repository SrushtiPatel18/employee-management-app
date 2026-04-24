# COMP3133_101485546_Assignment1

Description

Backend Employee Management System built using Node.js, Express, GraphQL (Apollo Server), and MongoDB.
This project supports user authentication and full employee CRUD operations with image upload via Cloudinary.

Technologies Used

Node.js

Express.js

Apollo Server (GraphQL)

MongoDB (Mongoose)

Cloudinary (Employee Photos)

JWT Authentication

Postman (API Testing)


Features

User Signup & Login

Add, Update, Delete Employees

Get All Employees

Search Employee by ID

Search by Designation or Department

Input Validation & Error Handling

Employee Photo Upload (Cloudinary)


How to Run

Install dependencies:

npm install


Create .env file and add:

PORT=4000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
CLOUDINARY_CLOUD_NAME=xxxx
CLOUDINARY_API_KEY=xxxx
CLOUDINARY_API_SECRET=xxxx


Start server:

node server.js


GraphQL Endpoint:

http://localhost:4000/graphql

Postman Collection

Included in submission:

COMP3133_Assignment1_PostmanCollection.json

Sample Login User

Email: testuser1@gmail.com

Password: Test1234

GitHub Repository

https://github.com/SrushtiPatel18/COMP3133_101485546_Assignment1