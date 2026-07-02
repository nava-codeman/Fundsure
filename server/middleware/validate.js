const { body, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: errors.array().map(err => ({ field: err.path, message: err.msg })),
    });
  }
  next();
};

const registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('role')
    .isIn(['donor', 'ngo'])
    .withMessage('Role must be donor or ngo'),
  handleValidationErrors,
];

const loginValidation = [
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidationErrors,
];

const ngoRegistrationValidation = [
  body('name').trim().notEmpty().withMessage('NGO name is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  handleValidationErrors,
];

const fundRequestValidation = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('amountNeeded').isNumeric().withMessage('Amount must be a number').custom(val => val > 0).withMessage('Amount must be positive'),
  body('deadline').optional().isISO8601().withMessage('Deadline must be a valid date'),
  handleValidationErrors,
];

const donateValidation = [
  body('ngoId').notEmpty().withMessage('NGO ID is required'),
  body('amount').isNumeric().withMessage('Amount must be a number').custom(val => val > 0).withMessage('Amount must be positive'),
  handleValidationErrors,
];

const updateProfileValidation = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('email').optional().isEmail().withMessage('Valid email is required').normalizeEmail(),
  handleValidationErrors,
];

const changePasswordValidation = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  handleValidationErrors,
];

module.exports = {
  registerValidation,
  loginValidation,
  ngoRegistrationValidation,
  fundRequestValidation,
  donateValidation,
  updateProfileValidation,
  changePasswordValidation,
};
