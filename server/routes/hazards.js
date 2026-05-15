const express = require('express');
const router = express.Router();
const db = require('../models/database');

router.get('/', (req, res) => {
  try {
    const filters = {
      status: req.query.status,
      riskLevel: req.query.riskLevel,
      area: req.query.area,
      responsiblePerson: req.query.responsiblePerson
    };
    const hazards = db.getHazards(filters);
    res.json({ success: true, data: hazards });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取隐患列表失败', error: error.message });
  }
});

router.get('/:id', (req, res) => {
  try {
    const hazard = db.getHazardById(req.params.id);
    if (!hazard) {
      return res.status(404).json({ success: false, message: '隐患不存在' });
    }
    
    const rectifications = db.getRectifications({ hazardId: req.params.id });
    const reviews = db.getReviews({ hazardId: req.params.id });
    
    res.json({ 
      success: true, 
      data: {
        ...hazard,
        rectifications,
        reviews
      } 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取隐患详情失败', error: error.message });
  }
});

router.post('/', (req, res) => {
  try {
    const { 
      planId, title, description, area, riskLevel,
      discoverer, discovererRole, discoverDate,
      responsiblePerson, responsiblePersonRole, deadline
    } = req.body;
    
    if (!title || !area || !riskLevel || !discoverer || !responsiblePerson || !deadline) {
      return res.status(400).json({ success: false, message: '必填项不能为空' });
    }

    const hazard = db.createHazard({
      planId,
      title,
      description,
      area,
      riskLevel,
      discoverer,
      discovererRole,
      discoverDate: discoverDate || new Date().toISOString().split('T')[0],
      responsiblePerson,
      responsiblePersonRole,
      deadline
    });

    res.json({ success: true, data: hazard, message: '隐患上报成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '隐患上报失败', error: error.message });
  }
});

router.put('/:id', (req, res) => {
  try {
    const updates = req.body;
    const updatedHazard = db.updateHazard(req.params.id, updates);

    if (!updatedHazard) {
      return res.status(404).json({ success: false, message: '隐患不存在' });
    }

    res.json({ success: true, data: updatedHazard, message: '隐患更新成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新隐患失败', error: error.message });
  }
});

router.post('/:id/rectify', (req, res) => {
  try {
    const { description, rectifier, rectifierRole } = req.body;
    
    if (!description || !rectifier) {
      return res.status(400).json({ success: false, message: '整改描述和整改人不能为空' });
    }

    const hazard = db.getHazardById(req.params.id);
    if (!hazard) {
      return res.status(404).json({ success: false, message: '隐患不存在' });
    }

    const rectification = db.createRectification({
      hazardId: req.params.id,
      description,
      rectifier,
      rectifierRole,
      submitDate: new Date().toISOString().split('T')[0]
    });

    db.updateHazard(req.params.id, { status: 'pending_review' });

    res.json({ success: true, data: rectification, message: '整改提交成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '提交整改失败', error: error.message });
  }
});

router.post('/:id/review', (req, res) => {
  try {
    const { rectificationId, result, description, reviewer, reviewerRole } = req.body;
    
    if (!rectificationId || !result || !reviewer) {
      return res.status(400).json({ success: false, message: '必填项不能为空' });
    }

    const hazard = db.getHazardById(req.params.id);
    if (!hazard) {
      return res.status(404).json({ success: false, message: '隐患不存在' });
    }

    const rectification = db.getRectificationById(rectificationId);
    if (!rectification) {
      return res.status(404).json({ success: false, message: '整改记录不存在' });
    }

    if (rectification.hazardId !== req.params.id) {
      return res.status(400).json({ success: false, message: '整改记录与隐患不匹配' });
    }

    if (rectification.status === 'approved') {
      return res.status(400).json({ success: false, message: '该整改已通过复验，不可重复审核' });
    }

    const review = db.createReview({
      rectificationId,
      hazardId: req.params.id,
      result,
      description,
      reviewer,
      reviewerRole,
      reviewDate: new Date().toISOString().split('T')[0]
    });

    if (result === 'pass') {
      db.updateHazard(req.params.id, { status: 'closed' });
      db.updateRectification(rectificationId, { status: 'approved' });
    } else {
      db.updateHazard(req.params.id, { status: 'rectifying' });
      db.updateRectification(rectificationId, { status: 'rejected', rejectReason: description });
    }

    res.json({ success: true, data: review, message: '复验完成' });
  } catch (error) {
    res.status(500).json({ success: false, message: '复验失败', error: error.message });
  }
});

router.get('/statistics/summary', (req, res) => {
  try {
    const stats = db.getStatistics();
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取统计数据失败', error: error.message });
  }
});

module.exports = router;
