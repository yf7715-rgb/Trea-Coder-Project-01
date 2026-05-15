const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '../public')));

const db = require('./database');

app.get('/api/routes', (req, res) => {
  res.json(db.getRoutes());
});

app.get('/api/routes/:id', (req, res) => {
  const route = db.getRouteById(req.params.id);
  if (!route) return res.status(404).json({ error: '线路不存在' });
  res.json(route);
});

app.post('/api/routes', (req, res) => {
  const route = db.createRoute(req.body);
  res.status(201).json(route);
});

app.put('/api/routes/:id', (req, res) => {
  const route = db.updateRoute(req.params.id, req.body);
  if (!route) return res.status(404).json({ error: '线路不存在' });
  res.json(route);
});

app.delete('/api/routes/:id', (req, res) => {
  const success = db.deleteRoute(req.params.id);
  if (!success) return res.status(404).json({ error: '线路不存在' });
  res.json({ success: true });
});

app.get('/api/students', (req, res) => {
  const { routeId } = req.query;
  res.json(db.getStudents(routeId));
});

app.get('/api/students/:id', (req, res) => {
  const student = db.getStudentById(req.params.id);
  if (!student) return res.status(404).json({ error: '学生不存在' });
  res.json(student);
});

app.post('/api/students', (req, res) => {
  const student = db.createStudent(req.body);
  res.status(201).json(student);
});

app.put('/api/students/:id', (req, res) => {
  const student = db.updateStudent(req.params.id, req.body);
  if (!student) return res.status(404).json({ error: '学生不存在' });
  res.json(student);
});

app.delete('/api/students/:id', (req, res) => {
  const success = db.deleteStudent(req.params.id);
  if (!success) return res.status(404).json({ error: '学生不存在' });
  res.json({ success: true });
});

app.get('/api/shifts', (req, res) => {
  const { routeId, date } = req.query;
  res.json(db.getShifts(routeId, date));
});

app.get('/api/shifts/:id', (req, res) => {
  const shift = db.getShiftById(req.params.id);
  if (!shift) return res.status(404).json({ error: '班次不存在' });
  res.json(shift);
});

app.post('/api/shifts', (req, res) => {
  const shift = db.createShift(req.body);
  res.status(201).json(shift);
});

app.put('/api/shifts/:id', (req, res) => {
  const shift = db.updateShift(req.params.id, req.body);
  if (!shift) return res.status(404).json({ error: '班次不存在' });
  res.json(shift);
});

app.post('/api/attendance', (req, res) => {
  const attendance = db.createAttendance(req.body);
  res.status(201).json(attendance);
});

app.get('/api/attendance', (req, res) => {
  const { shiftId, studentId } = req.query;
  res.json(db.getAttendances(shiftId, studentId));
});

app.put('/api/attendance/:id', (req, res) => {
  const attendance = db.updateAttendance(req.params.id, req.body);
  if (!attendance) return res.status(404).json({ error: '记录不存在' });
  res.json(attendance);
});

app.get('/api/leaves', (req, res) => {
  const { studentId, date } = req.query;
  res.json(db.getLeaves(studentId, date));
});

app.post('/api/leaves', (req, res) => {
  const leave = db.createLeave(req.body);
  res.status(201).json(leave);
});

app.put('/api/leaves/:id', (req, res) => {
  const leave = db.updateLeave(req.params.id, req.body);
  if (!leave) return res.status(404).json({ error: '请假记录不存在' });
  res.json(leave);
});

app.get('/api/notifications', (req, res) => {
  const { studentId } = req.query;
  res.json(db.getNotifications(studentId));
});

app.post('/api/notifications', (req, res) => {
  const notification = db.createNotification(req.body);
  res.status(201).json(notification);
});

app.get('/api/alerts', (req, res) => {
  const { date } = req.query;
  res.json(db.getAlerts(date));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.listen(PORT, () => {
  console.log(`校车管理系统运行在 http://localhost:${PORT}`);
});
