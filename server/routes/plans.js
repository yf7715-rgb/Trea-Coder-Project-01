const express = require('express');
const router = express.Router();
const db = require('../models/database');

router.get('/', (req, res) => {
  try {
    const filters = {
      status: req.query.status,
      area: req.query.area
    };
    const plans = db.getInspectionPlans(filters);
    res.json({ success: true, data: plans });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取巡查计划失败', error: error.message });
  }
});

router.get('/:id', (req, res) => {
  try {
    const plan = db.getInspectionPlanById(req.params.id);
    if (!plan) {
      return res.status(404).json({ success: false, message: '巡查计划不存在' });
    }
    res.json({ success: true, data: plan });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取巡查计划失败', error: error.message });
  }
});

router.post('/', (req, res) => {
  try {
    const { title, area, inspector, inspectorRole, planDate, description } = req.body;
    
    if (!title || !area || !inspector || !planDate) {
      return res.status(400).json({ success: false, message: '必填项不能为空' });
    }

    const plan = db.createInspectionPlan({
      title,
      area,
      inspector,
      inspectorRole,
      planDate,
      description
    });

    res.json({ success: true, data: plan, message: '巡查计划创建成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '创建巡查计划失败', error: error.message });
  }
});

router.put('/:id', (req, res) => {
  try {
    const { title, area, inspector, inspectorRole, planDate, description, status } = req.body;
    
    const updatedPlan = db.updateInspectionPlan(req.params.id, {
      title,
      area,
      inspector,
      inspectorRole,
      planDate,
      description,
      status
    });

    if (!updatedPlan) {
      return res.status(404).json({ success: false, message: '巡查计划不存在' });
    }

    res.json({ success: true, data: updatedPlan, message: '巡查计划更新成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新巡查计划失败', error: error.message });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const deleted = db.deleteInspectionPlan(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: '巡查计划不存在' });
    }
    res.json({ success: true, message: '巡查计划删除成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '删除巡查计划失败', error: error.message });
  }
});

module.exports = router;
