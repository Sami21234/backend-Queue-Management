// const Token = require('../models/Token');
// const tokenService = require('../services/tokenService');

// exports.generateToken = async (req, res, next) => {
//   try {
//     const { category = 'general', customerName } = req.body;  // Add customerName
//     const date = tokenService.getTodayString();
//     const nextNumber = await tokenService.getNextNumberForDate(date);
//     const token = await Token.create({ number: nextNumber, category, date });
    
//     // Return data matching what frontend expects
//     res.status(201).json({ 
//       success: true,
//       token: {
//         tokenNumber: token.number,
//         customerName: customerName || 'Guest',  // Include customerName
//         serviceType: token.category,  // Use serviceType instead of category
//         estimatedWait: '6 min'
//       }
//     });
//   } catch (err) { 
//     next(err); 
//   }
// };

// exports.nextToken = async (req, res, next) => {
//   try {
//     const { counterId } = req.body;
//     const result = await tokenService.assignNextToken(counterId, req.user);
//     res.json({ success: true, ...result });
//   } catch (err) { 
//     next(err); 
//   }
// };

// exports.serveToken = async (req, res, next) => {
//   try {
//     const { tokenNumber, counterId } = req.body;
//     const result = await tokenService.serveToken(tokenNumber, counterId, req.user);
//     res.json({ success: true, ...result });
//   } catch (err) { 
//     next(err); 
//   }
// };

// exports.skipToken = async (req, res, next) => {
//   try {
//     const { tokenNumber, counterId } = req.body;
//     const result = await tokenService.skipToken(tokenNumber, counterId, req.user);
//     res.json({ success: true, ...result });
//   } catch (err) { 
//     next(err); 
//   }
// };

const Token = require('../models/Token');
const tokenService = require('../services/tokenService');

exports.generateToken = async (req, res, next) => {
  try {
    const { category = 'general', customerName } = req.body;
    const date = tokenService.getTodayString();
    const nextNumber = await tokenService.getNextNumberForDate(date);
    
    // Save with customerName
    const token = await Token.create({ 
      number: nextNumber, 
      category, 
      date,
      customerName: customerName || 'Guest'
    });
    
    // Emit to all connected clients via Socket.IO
    const io = req.app.get('io');
    if (io) {
      io.emit('tokenGenerated', {
        tokenNumber: token.number,
        customerName: token.customerName,
        serviceType: token.category
      });
    }
    
    res.status(201).json({ 
      success: true,
      token: {
        tokenNumber: token.number,
        customerName: token.customerName,
        serviceType: token.category,
        estimatedWait: '6 min'
      }
    });
  } catch (err) { 
    next(err); 
  }
};
// ADD THIS NEW FUNCTION
exports.getQueueStatus = async (req, res, next) => {
  try {
    const date = tokenService.getTodayString();
    const tokens = await Token.find({ date }).sort({ number: 1 });
    
    const stats = {
      waiting: tokens.filter(t => t.status === 'waiting').length,
      serving: tokens.filter(t => t.status === 'serving').length,
      completed: tokens.filter(t => t.status === 'completed').length,
      todayTotal: tokens.length
    };
    
    const queue = tokens.map(t => ({
      queueNo: t.number,
      customer: t.customerName || 'Guest',
      service: t.category,
      status: t.status || 'Waiting',
      time: new Date(t.createdAt).toLocaleTimeString('en-US', { hour12: true })
    }));
    
    res.json({ success: true, stats, queue });
  } catch (err) { 
    next(err); 
  }
};

exports.nextToken = async (req, res, next) => {
  try {
    const { counterId } = req.body;
    const result = await tokenService.assignNextToken(counterId, req.user);
    res.json({ success: true, ...result });
  } catch (err) { 
    next(err); 
  }
};

exports.serveToken = async (req, res, next) => {
  try {
    const { tokenNumber, counterId } = req.body;
    const result = await tokenService.serveToken(tokenNumber, counterId, req.user);
    res.json({ success: true, ...result });
  } catch (err) { 
    next(err); 
  }
};

exports.skipToken = async (req, res, next) => {
  try {
    const { tokenNumber, counterId } = req.body;
    const result = await tokenService.skipToken(tokenNumber, counterId, req.user);
    res.json({ success: true, ...result });
  } catch (err) { 
    next(err); 
  }
};