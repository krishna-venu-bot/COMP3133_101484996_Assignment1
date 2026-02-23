const bcrypt = require("bcryptjs");
const cloudinary = require("../config/cloudinary");
const User = require("../models/User");
const Employee = require("../models/Employee");

const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const resolvers = {
  Query: {
    login: async (_, { username, email, password }) => {
      const user = await User.findOne({
        $or: [{ username }, { email }],
      });

      if (!user) throw new Error("User not found");

      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) throw new Error("Invalid password");

      return {
        message: "Login successful",
        user,
      };
    },

    getAllEmployees: async () => {
      return await Employee.find();
    },

    searchEmployeeById: async (_, { id }) => {
      const employee = await Employee.findById(id);
      if (!employee) throw new Error("Employee not found");
      return employee;
    },

    searchEmployee: async (_, { designation, department }) => {
      const filter = {};
      if (designation) filter.designation = designation;
      if (department) filter.department = department;
      return await Employee.find(filter);
    },
  },

  Mutation: {
    signup: async (_, { username, email, password }) => {
      if (!username || !email || !password) {
        throw new Error("All fields are required");
      }

      if (!isValidEmail(email)) {
        throw new Error("Invalid email format");
      }

      if (password.length < 6) {
        throw new Error("Password must be at least 6 characters");
      }

      const existingUser = await User.findOne({
        $or: [{ email }, { username }],
      });

      if (existingUser) {
        throw new Error("User already exists");
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const newUser = new User({
        username,
        email,
        password: hashedPassword,
      });

      const savedUser = await newUser.save();

      return {
        message: "User registered successfully",
        user: savedUser,
      };
    },

    addEmployee: async (_, args) => {
      const {
        first_name,
        last_name,
        email,
        gender,
        designation,
        salary,
        date_of_joining,
        department,
        employee_photo,
      } = args;

      if (!first_name || !last_name || !designation || !department) {
        throw new Error("Required fields are missing");
      }

      if (email && !isValidEmail(email)) {
        throw new Error("Invalid email format");
      }

      if (gender && !["Male", "Female", "Other"].includes(gender)) {
        throw new Error("Gender must be Male, Female, or Other");
      }

      if (salary < 1000) {
        throw new Error("Salary must be at least 1000");
      }

      if (!date_of_joining) {
        throw new Error("Date of joining is required");
      }

      let photoUrl = "";

      if (employee_photo) {
        const uploadResponse = await cloudinary.uploader.upload(
          employee_photo,
          { folder: "employees" }
        );
        photoUrl = uploadResponse.secure_url;
      }

      const employee = new Employee({
        ...args,
        employee_photo: photoUrl,
      });

      return await employee.save();
    },

    updateEmployee: async (_, { id, ...updates }) => {
      if (updates.email && !isValidEmail(updates.email)) {
        throw new Error("Invalid email format");
      }

      if (updates.salary && updates.salary < 1000) {
        throw new Error("Salary must be at least 1000");
      }

      if (
        updates.gender &&
        !["Male", "Female", "Other"].includes(updates.gender)
      ) {
        throw new Error("Gender must be Male, Female, or Other");
      }

      const updated = await Employee.findByIdAndUpdate(
        id,
        updates,
        { new: true }
      );

      if (!updated) throw new Error("Employee not found");

      return updated;
    },

    deleteEmployee: async (_, { id }) => {
      const deleted = await Employee.findByIdAndDelete(id);
      if (!deleted) throw new Error("Employee not found");
      return "Employee deleted successfully";
    },
  },
};

module.exports = resolvers;