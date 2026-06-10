const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: "Admin access only"
  });
};

const adminOrManager = (req, res, next) => {
  if (
    req.user &&
    (req.user.role === "admin" || req.user.role === "manager")
  ) {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: "Admin or manager access only"
  });
};

module.exports = {
  adminOnly,
  adminOrManager
};