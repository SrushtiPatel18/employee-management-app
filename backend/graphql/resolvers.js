const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Employee = require("../models/Employee");
const cloudinary = require("../utils/cloudinary");
const { generateToken } = require("../utils/auth");

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function requireAuth(user) {
  if (!user) {
    throw new Error("Unauthorized. Please login first.");
  }
}

const resolvers = {
  Query: {
    getAllEmployees: async (_, __, { user }) => {
      try {
        requireAuth(user);

        const employees = await Employee.find().sort({ created_at: -1 });
        return { success: true, message: "Employees fetched", employees };
      } catch (err) {
        return { success: false, message: err.message, employees: [] };
      }
    },

    getEmployeeByEid: async (_, { eid }, { user }) => {
      try {
        requireAuth(user);

        const employee = await Employee.findById(eid);
        if (!employee) {
          return { success: false, message: "Employee not found", employee: null };
        }

        return { success: true, message: "Employee fetched", employee };
      } catch (err) {
        return { success: false, message: "Invalid employee id", employee: null };
      }
    },

    searchEmployees: async (_, { designation, department }, { user }) => {
      try {
        requireAuth(user);

        if (!designation && !department) {
          return {
            success: false,
            message: "Provide designation or department",
            employees: []
          };
        }

        const query = { $or: [] };

        if (designation) {
          query.$or.push({
            designation: { $regex: designation, $options: "i" }
          });
        }

        if (department) {
          query.$or.push({
            department: { $regex: department, $options: "i" }
          });
        }

        const employees = await Employee.find(query).sort({ created_at: -1 });

        return { success: true, message: "Search results", employees };
      } catch (err) {
        return { success: false, message: err.message, employees: [] };
      }
    }
  },

  Mutation: {
    signup: async (_, { input }) => {
      try {
        const { username, email, password } = input;

        if (!username || !email || !password) {
          return { success: false, message: "All fields are required" };
        }

        if (!isValidEmail(email)) {
          return { success: false, message: "Invalid email format" };
        }

        if (password.length < 6) {
          return { success: false, message: "Password must be at least 6 characters" };
        }

        const existingEmail = await User.findOne({ email: email.toLowerCase() });
        if (existingEmail) {
          return { success: false, message: "Email already exists" };
        }

        const existingUsername = await User.findOne({ username });
        if (existingUsername) {
          return { success: false, message: "Username already exists" };
        }

        const hashed = await bcrypt.hash(password, 10);

        const user = await User.create({
          username,
          email: email.toLowerCase(),
          password: hashed
        });

        const token = generateToken(user);

        return {
          success: true,
          message: "Signup successful",
          token,
          user
        };
      } catch (err) {
        return { success: false, message: err.message };
      }
    },

    login: async (_, { usernameOrEmail, password }) => {
      try {
        const user = await User.findOne({
          $or: [
            { username: usernameOrEmail },
            { email: usernameOrEmail.toLowerCase() }
          ]
        });

        if (!user) {
          return { success: false, message: "User not found" };
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
          return { success: false, message: "Invalid credentials" };
        }

        const token = generateToken(user);

        return {
          success: true,
          message: "Login successful",
          token,
          user
        };
      } catch (err) {
        return { success: false, message: err.message };
      }
    },

    addEmployee: async (_, { input }, { user }) => {
      try {
        requireAuth(user);

        const {
          first_name,
          last_name,
          email,
          gender,
          designation,
          salary,
          date_of_joining,
          department,
          employee_photo_base64
        } = input;

        if (
          !first_name ||
          !last_name ||
          !email ||
          !gender ||
          !designation ||
          salary === undefined ||
          !date_of_joining ||
          !department
        ) {
          return { success: false, message: "Missing required fields", employee: null };
        }

        if (!isValidEmail(email)) {
          return { success: false, message: "Invalid email format", employee: null };
        }

        if (!["Male", "Female", "Other"].includes(gender)) {
          return {
            success: false,
            message: "Gender must be Male, Female, or Other",
            employee: null
          };
        }

        if (salary < 1000) {
          return { success: false, message: "Salary must be at least 1000", employee: null };
        }

        const existingEmail = await Employee.findOne({ email: email.toLowerCase() });
        if (existingEmail) {
          return { success: false, message: "Employee email already exists", employee: null };
        }

        let photoUrl = "";

        if (employee_photo_base64 && employee_photo_base64.trim() !== "") {
          const uploadResult = await cloudinary.uploader.upload(employee_photo_base64, {
            folder: "comp3133_assignment1_employees"
          });
          photoUrl = uploadResult.secure_url;
        }

        const employee = await Employee.create({
          first_name,
          last_name,
          email: email.toLowerCase(),
          gender,
          designation,
          salary,
          date_of_joining: new Date(date_of_joining),
          department,
          employee_photo: photoUrl
        });

        return { success: true, message: "Employee added", employee };
      } catch (err) {
        return { success: false, message: err.message, employee: null };
      }
    },

    updateEmployeeByEid: async (_, { eid, input }, { user }) => {
      try {
        requireAuth(user);

        const update = { ...input };

        if (update.email) {
          if (!isValidEmail(update.email)) {
            return { success: false, message: "Invalid email format", employee: null };
          }

          update.email = update.email.toLowerCase();

          const emailTaken = await Employee.findOne({
            email: update.email,
            _id: { $ne: eid }
          });

          if (emailTaken) {
            return {
              success: false,
              message: "Email already in use by another employee",
              employee: null
            };
          }
        }

        if (update.gender && !["Male", "Female", "Other"].includes(update.gender)) {
          return {
            success: false,
            message: "Gender must be Male, Female, or Other",
            employee: null
          };
        }

        if (update.salary !== undefined && update.salary < 1000) {
          return { success: false, message: "Salary must be at least 1000", employee: null };
        }

        if (update.date_of_joining) {
          update.date_of_joining = new Date(update.date_of_joining);
        }

        if (update.employee_photo_base64 && update.employee_photo_base64.trim() !== "") {
          const uploadResult = await cloudinary.uploader.upload(update.employee_photo_base64, {
            folder: "comp3133_assignment1_employees"
          });
          update.employee_photo = uploadResult.secure_url;
        }

        delete update.employee_photo_base64;

        const employee = await Employee.findByIdAndUpdate(eid, update, {
          new: true,
          runValidators: true
        });

        if (!employee) {
          return { success: false, message: "Employee not found", employee: null };
        }

        return { success: true, message: "Employee updated", employee };
      } catch (err) {
        return { success: false, message: "Invalid employee id or update error", employee: null };
      }
    },

    deleteEmployeeByEid: async (_, { eid }, { user }) => {
      try {
        requireAuth(user);

        const employee = await Employee.findByIdAndDelete(eid);

        if (!employee) {
          return { success: false, message: "Employee not found" };
        }

        return { success: true, message: "Employee deleted" };
      } catch (err) {
        return { success: false, message: "Invalid employee id" };
      }
    }
  }
};

module.exports = resolvers;