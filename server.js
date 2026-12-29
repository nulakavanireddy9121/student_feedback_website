const express = require("express");
const session = require("express-session");
const fs = require("fs");
const dotenv = require("dotenv");

dotenv.config();

const app = express();

app.use(express.json());
app.use(express.static("public"));

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax" }
}));

const file = "students.json";

function getStudents() {
    if (!fs.existsSync(file)) {
        fs.writeFileSync(file, "[]");
    }
    return JSON.parse(fs.readFileSync(file));
}

// Student login
app.post("/login", (req, res) => {
    const { rollno, name, branch } = req.body;

    if (!rollno || !name || !branch) {
        return res.status(400).json({ message: "Fill all details" });
    }

    req.session.student = { rollno, name, branch };

    res.json({ message: "Login successful" });
});

// Submit feedback
app.post("/feedback", (req, res) => {
    if (!req.session.student) {
        return res.status(401).json({ message: "Please login first" });
    }

    const { courses, comments } = req.body;

    if (!Array.isArray(courses) || courses.length === 0) {
        return res.status(400).json({ message: "Select a course" });
    }

    const students = getStudents();

    students.push({
        ...req.session.student,
        courses,
        comments,
        date: new Date().toLocaleString()
    });

    fs.writeFileSync(file, JSON.stringify(students, null, 2));

    res.json({ message: "Feedback submitted successfully!" });
});

// Admin login
app.post("/admin-login", (req, res) => {
    if (req.body.password === process.env.ADMIN_PASSWORD) {
        req.session.isAdmin = true;
        return res.json({ message: "Admin login successful" });
    }

    res.status(401).json({ message: "Incorrect password" });
});

// Admin student details
app.get("/admin-data", (req, res) => {
    if (!req.session.isAdmin) {
        return res.status(403).json({ message: "Access denied" });
    }

    res.json(getStudents());
});

app.listen(3000, () => {
    console.log("Website running at http://localhost:3000");
});