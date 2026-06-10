const Supplier = require("../models/supplierModel");
const Purchase = require("../models/purchaseModel");

const createSupplier = async (req, res) => {
  try {
    const { name, phone, email, address, companyName, status } = req.body;

    if (!name || !phone) {
      return res.status(400).json({
        success: false,
        message: "Name and phone are required"
      });
    }

    const supplier = await Supplier.create({
      name,
      phone,
      email,
      address,
      companyName,
      status: status || "active"
    });

    res.status(201).json({
      success: true,
      message: "Supplier created successfully",
      supplier
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Supplier create failed",
      error: error.message
    });
  }
};

const getSuppliers = async (req, res) => {
  try {
    const { search, status } = req.query;

    let filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { companyName: { $regex: search, $options: "i" } }
      ];
    }

    if (status) {
      filter.status = status;
    }

    const suppliers = await Supplier.find(filter).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: suppliers.length,
      suppliers
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Suppliers fetch failed",
      error: error.message
    });
  }
};

const getSupplierById = async (req, res) => {
  try {
    const supplier = await Supplier.findById(req.params.id);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found"
      });
    }

    const purchases = await Purchase.find({ supplier: supplier._id }).sort({
      createdAt: -1
    });

    res.json({
      success: true,
      supplier,
      purchases
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Supplier fetch failed",
      error: error.message
    });
  }
};

const updateSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found"
      });
    }

    res.json({
      success: true,
      message: "Supplier updated successfully",
      supplier
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Supplier update failed",
      error: error.message
    });
  }
};

const updateSupplierStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["active", "inactive"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be active or inactive"
      });
    }

    const supplier = await Supplier.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found"
      });
    }

    res.json({
      success: true,
      message: "Supplier status updated successfully",
      supplier
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Supplier status update failed",
      error: error.message
    });
  }
};

const deleteSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndDelete(req.params.id);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found"
      });
    }

    res.json({
      success: true,
      message: "Supplier deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Supplier delete failed",
      error: error.message
    });
  }
};

module.exports = {
  createSupplier,
  getSuppliers,
  getSupplierById,
  updateSupplier,
  updateSupplierStatus,
  deleteSupplier
};