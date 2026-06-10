const express = require("express");
const {createProduct,getProducts,getProductById,getProductByBarcode,updateProduct,deleteProduct,posProductSearch} = require("../controllers/productController");

const { authMiddleWare } = require("../middleware/authMiddleware");
const { adminOrManager } = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadsMiddleware");

const router = express.Router();

router.get("/", authMiddleWare, getProducts);
router.get("/barcode/:barcode", authMiddleWare, getProductByBarcode);
router.get("/:id", authMiddleWare, getProductById);

router.post( "/",authMiddleWare,adminOrManager,upload.single("image"), createProduct);

router.put( "/:id",authMiddleWare, adminOrManager, upload.single("image"), updateProduct);
router.get("/pos/search", authMiddleWare, posProductSearch);

router.delete("/:id", authMiddleWare, adminOrManager, deleteProduct);


module.exports = router;