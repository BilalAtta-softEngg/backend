const Customer = require("../models/customerModel");
const Sale = require("../models/saleModel");

const createCustomer = async (req, res) => {
  try {
    const { name, phone, email, address } = req.body;

    if (!name || !phone) {
      return res.status(400).json({
        success: false,
        message: "Name and phone are required"
      });
    }

    const customer = await Customer.create({
      name,
      phone,
      email,
      address
    });

    res.status(201).json({
      success: true,
      message: "Customer created successfully",
      customer
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Customer create failed",
      error: error.message
    });
  }
};

const getCustomers = async (req, res) => {
  try {
    const { search, status } = req.query;

    let filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } }
      ];
    }

    if (status) {
      filter.status = status;
    }

    const customers = await Customer.find(filter).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: customers.length,
      customers
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Customers fetch failed",
      error: error.message
    });
  }
};

const getCustomerById = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found"
      });
    }

    const sales = await Sale.find({ customer: customer._id }).sort({
      createdAt: -1
    });

    res.json({
      success: true,
      customer,
      sales
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Customer fetch failed",
      error: error.message
    });
  }
};

const updateCustomer = async (req, res) => {
  try {
    const customer = await Customer.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found"
      });
    }

    res.json({
      success: true,
      message: "Customer updated successfully",
      customer
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Customer update failed",
      error: error.message
    });
  }
};

const updateCustomerStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["active", "inactive"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be active or inactive"
      });
    }

    const customer = await Customer.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found"
      });
    }

    res.json({
      success: true,
      message: "Customer status updated successfully",
      customer
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Customer status update failed",
      error: error.message
    });
  }
};

const deleteCustomer = async (req, res) => {
  try {
    const customer = await Customer.findByIdAndDelete(req.params.id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found"
      });
    }

    res.json({
      success: true,
      message: "Customer deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Customer delete failed",
      error: error.message
    });
  }
};

module.exports = {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  updateCustomerStatus,
  deleteCustomer
};