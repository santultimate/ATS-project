const { body, validationResult } = require('express-validator');

/**
 * Validation rules for order placement
 */
const validateOrder = [
  body('userId')
    .isInt({ min: 1 })
    .withMessage('userId must be a positive integer'),
  
  body('symbol')
    .trim()
    .notEmpty()
    .withMessage('symbol is required')
    .matches(/^[A-Z0-9]+$/)
    .withMessage('symbol must be uppercase alphanumeric (e.g., BTCUSDT)'),
  
  body('side')
    .isIn(['BUY', 'SELL'])
    .withMessage('side must be BUY or SELL'),
  
  body('type')
    .isIn(['MARKET', 'LIMIT'])
    .withMessage('type must be MARKET or LIMIT'),
  
  body('quantity')
    .isFloat({ min: 0.00000001 })
    .withMessage('quantity must be a positive number'),
  
  body('price')
    .optional()
    .isFloat({ min: 0.00000001 })
    .withMessage('price must be a positive number'),
  
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }
    
    // Additional validation: price required for LIMIT orders
    if (req.body.type === 'LIMIT' && !req.body.price) {
      return res.status(400).json({
        success: false,
        message: 'price is required for LIMIT orders',
      });
    }
    
    next();
  },
];

module.exports = validateOrder;

