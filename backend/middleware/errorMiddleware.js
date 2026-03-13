const logger = require('../services/LoggerService');

const globalErrorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  if (process.env.NODE_ENV === 'development') {
    logger.error('Error 💥', {
      status: err.status,
      error: err,
      message: err.message,
      stack: err.stack
    });

    res.status(err.statusCode).json({
      success: false,
      status: err.status,
      error: err,
      message: err.message,
      stack: err.stack
    });
  } else {
    // Producción: no filtrar stack traces a los usuarios
    if (err.isOperational) {
      res.status(err.statusCode).json({
        success: false,
        status: err.status,
        message: err.message
      });
    } else {
      // Errores de programación o desconocidos
      logger.error('ERROR CRÍTICO 💥', err);
      res.status(500).json({
        success: false,
        status: 'error',
        message: 'Algo salió muy mal.'
      });
    }
  }
};

module.exports = globalErrorHandler;
