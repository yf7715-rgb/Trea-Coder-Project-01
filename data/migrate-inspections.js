const { loadData, saveData } = require('./database');

console.log('========================================');
console.log('  数据迁移脚本 - 复查工单统一迁移');
console.log('========================================\n');

const data = loadData();
let changes = [];

const inspections = data.inspections || [];
const tickets = data.tickets || [];
const rooms = data.rooms || [];

const ticketInspectionMap = {};

for (const inspection of inspections) {
  if (!ticketInspectionMap[inspection.ticketId]) {
    ticketInspectionMap[inspection.ticketId] = [];
  }
  ticketInspectionMap[inspection.ticketId].push(inspection);
}

for (const [ticketId, ticketInspections] of Object.entries(ticketInspectionMap)) {
  const passedInspections = ticketInspections.filter(i => i.result === 'passed');
  const failedInspections = ticketInspections.filter(i => i.result === 'failed');
  
  if (passedInspections.length > 0) {
    const ticket = tickets.find(t => t.id === ticketId);
    if (ticket) {
      if (ticket.status !== 'closed') {
        console.log(`[迁移] 工单 ${ticket.ticketNumber}: 状态 ${ticket.status} → closed`);
        ticket.status = 'closed';
        ticket.closedAt = ticket.closedAt || new Date().toISOString();
        changes.push(`工单 ${ticket.ticketNumber} 状态更新为 closed`);
      }
      
      if (passedInspections.length > 1) {
        console.log(`[清理] 工单 ${ticket.ticketNumber}: 发现 ${passedInspections.length} 条重复 passed 记录`);
        passedInspections.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        const toKeep = passedInspections[0];
        const toRemove = passedInspections.slice(1);
        
        for (const inspect of toRemove) {
          const idx = data.inspections.findIndex(i => i.id === inspect.id);
          if (idx !== -1) {
            data.inspections.splice(idx, 1);
            changes.push(`删除重复复查记录: ${inspect.id}`);
          }
        }
        
        console.log(`[清理] 保留最新的 passed 记录: ${toKeep.id}`);
      }
      
      const room = rooms.find(r => r.id === ticket.roomId);
      if (room) {
        if (room.status !== 'clean') {
          console.log(`[更新] 房间 ${room.roomNumber}: 状态 ${room.status} → clean`);
          room.status = 'clean';
          room.notes = '';
          room.lastCleanedAt = room.lastCleanedAt || new Date().toISOString();
          changes.push(`房间 ${room.roomNumber} 状态更新为 clean`);
        }
        
        if (room.hasActiveTicket) {
          const activeTickets = tickets.filter(
            t => t.roomId === room.id && 
                 !['completed', 'closed', 'cancelled'].includes(t.status)
          );
          const newHasActive = activeTickets.length > 0;
          
          if (room.hasActiveTicket !== newHasActive) {
            console.log(`[更新] 房间 ${room.roomNumber}: hasActiveTicket ${room.hasActiveTicket} → ${newHasActive}`);
            room.hasActiveTicket = newHasActive;
            changes.push(`房间 ${room.roomNumber} hasActiveTicket 更新为 ${newHasActive}`);
          }
        }
      }
    }
  }
}

if (changes.length === 0) {
  console.log('\n✓ 数据已处于最新状态，无需迁移');
} else {
  saveData(data);
  console.log(`\n✓ 数据迁移完成，共 ${changes.length} 项变更:`);
  changes.forEach((change, index) => {
    console.log(`  ${index + 1}. ${change}`);
  });
}

console.log('\n========================================');
