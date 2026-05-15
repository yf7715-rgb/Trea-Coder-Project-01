import { prescriptions, interventions, patients, medicines, doctors, pharmacists, statusMap, appConfig, fallbackTexts } from '../data/mockData.js'

let prescriptionData = [...prescriptions]
let interventionData = [...interventions]

function generateId(prefix) {
  return prefix + Date.now().toString().slice(-6) + Math.random().toString(36).slice(-2)
}

function getCurrentTime() {
  const now = new Date()
  return now.toISOString().slice(0, 19).replace('T', ' ')
}

function checkAllergies(patientId, medicineIds) {
  const patient = patients.find(p => p.id === patientId)
  if (!patient || patient.allergies.length === 0) return []

  const warnings = []
  const patientAllergies = patient.allergies

  medicineIds.forEach(medicineId => {
    const medicine = medicines.find(m => m.id === medicineId)
    if (!medicine) return

    const hasAllergy = medicine.contraindications.some(contra =>
      patientAllergies.some(allergy =>
        contra.includes(allergy)
      )
    )

    if (hasAllergy) {
      warnings.push({
        type: 'allergy',
        severity: 'danger',
        message: `患者对${patientAllergies.join('、')}过敏，${medicine.name}存在用药禁忌`,
        medicine: medicine.name
      })
    }
  })

  return warnings
}

function checkContraindications(patientId, medicineIds) {
  const patient = patients.find(p => p.id === patientId)
  if (!patient) return []

  const warnings = []
  const medicalHistory = patient.medicalHistory

  medicineIds.forEach(medicineId => {
    const medicine = medicines.find(m => m.id === medicineId)
    if (!medicine) return

    medicine.contraindications.forEach(contra => {
      medicalHistory.forEach(condition => {
        if (contra.includes(condition)) {
          warnings.push({
            type: 'contraindication',
            severity: 'warning',
            message: `患者有${condition}病史，${medicine.name}需谨慎使用`,
            medicine: medicine.name
          })
        }
      })
    })
  })

  return warnings
}

function checkInteractions(medicineIds) {
  if (medicineIds.length < 2) return []

  const warnings = []
  const medicineList = medicineIds.map(id => medicines.find(m => m.id === id)).filter(Boolean)

  for (let i = 0; i < medicineList.length; i++) {
    for (let j = i + 1; j < medicineList.length; j++) {
      const medA = medicineList[i]
      const medB = medicineList[j]

      const hasInteraction = medA.interactions.some(inter =>
        inter.includes(medB.name) || medB.interactions.some(interB => interB.includes(medA.name))
      )

      if (hasInteraction) {
        warnings.push({
          type: 'interaction',
          severity: 'warning',
          message: `${medA.name}与${medB.name}可能存在药物相互作用`,
          medicines: [medA.name, medB.name]
        })
      }
    }
  }

  return warnings
}

function getOperatorName(operatorId) {
  const pharmacist = pharmacists.find(p => p.id === operatorId)
  if (pharmacist) return `${pharmacist.name}（${pharmacist.title}）`
  const doctor = doctors.find(d => d.id === operatorId)
  if (doctor) return `${doctor.name}（${doctor.dept}）`
  return '系统'
}

export const api = {
  getPrescriptions: (status = null) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          let result = [...prescriptionData]
          if (status) {
            result = result.filter(p => p.status === status)
          }
          resolve(result)
        } catch (error) {
          reject(new Error('获取处方列表失败'))
        }
      }, 300)
    })
  },

  getPrescription: (id) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          const prescription = prescriptionData.find(p => p.id === id)
          if (prescription) {
            const medicineIds = prescription.items.map(item => item.medicineId)
            const warnings = [
              ...checkAllergies(prescription.patientId, medicineIds),
              ...checkContraindications(prescription.patientId, medicineIds),
              ...checkInteractions(medicineIds)
            ]
            resolve({ ...prescription, warnings })
          } else {
            reject(new Error('处方不存在'))
          }
        } catch (error) {
          reject(new Error('获取处方详情失败'))
        }
      }, 200)
    })
  },

  getPatient: (id) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          resolve(patients.find(p => p.id === id))
        } catch (error) {
          reject(new Error('获取患者信息失败'))
        }
      }, 100)
    })
  },

  getMedicine: (id) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          resolve(medicines.find(m => m.id === id))
        } catch (error) {
          reject(new Error('获取药品信息失败'))
        }
      }, 100)
    })
  },

  getMedicines: () => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          resolve([...medicines])
        } catch (error) {
          reject(new Error('获取药品列表失败'))
        }
      }, 200)
    })
  },

  getDoctor: (id) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          resolve(doctors.find(d => d.id === id))
        } catch (error) {
          reject(new Error('获取医生信息失败'))
        }
      }, 100)
    })
  },

  getPharmacist: (id) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          resolve(pharmacists.find(p => p.id === id))
        } catch (error) {
          reject(new Error('获取药师信息失败'))
        }
      }, 100)
    })
  },

  getOperatorName,

  approvePrescription: (id, pharmacistId, remark = '') => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          const index = prescriptionData.findIndex(p => p.id === id)
          if (index !== -1 && (prescriptionData[index].status === 'pending' || prescriptionData[index].status === 'rejected')) {
            const now = getCurrentTime()
            prescriptionData[index] = {
              ...prescriptionData[index],
              status: 'approved',
              auditorId: pharmacistId,
              approvedAt: now,
              auditRemark: remark || '审核通过',
              timeline: [
                ...prescriptionData[index].timeline,
                { status: 'approved', time: now, operator: pharmacistId, label: '审核通过', remark: remark || '药师审核通过' }
              ]
            }
            resolve(prescriptionData[index])
          } else {
            reject(new Error('审核失败：处方状态不正确'))
          }
        } catch (error) {
          reject(new Error('审核失败'))
        }
      }, 300)
    })
  },

  rejectPrescription: (id, pharmacistId, reason, suggestion) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          const index = prescriptionData.findIndex(p => p.id === id)
          if (index !== -1 && prescriptionData[index].status === 'pending') {
            const now = getCurrentTime()
            prescriptionData[index] = {
              ...prescriptionData[index],
              status: 'rejected',
              auditorId: pharmacistId,
              rejectedAt: now,
              rejectReason: reason,
              rejectSuggestion: suggestion,
              timeline: [
                ...prescriptionData[index].timeline,
                { status: 'rejected', time: now, operator: pharmacistId, label: '退回修改', remark: reason }
              ]
            }

            const newIntervention = {
              id: generateId('I'),
              prescriptionId: id,
              pharmacistId,
              type: 'reject',
              reason,
              suggestion,
              createdAt: now
            }
            interventionData.push(newIntervention)

            resolve({ prescription: prescriptionData[index], intervention: newIntervention })
          } else {
            reject(new Error('退回失败：处方状态不正确'))
          }
        } catch (error) {
          reject(new Error('退回失败'))
        }
      }, 300)
    })
  },

  dispensePrescription: (id, dispenserId) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          const index = prescriptionData.findIndex(p => p.id === id)
          if (index !== -1 && prescriptionData[index].status === 'approved') {
            const now = getCurrentTime()
            prescriptionData[index] = {
              ...prescriptionData[index],
              status: 'dispensed',
              dispenserId,
              dispensedAt: now,
              timeline: [
                ...prescriptionData[index].timeline,
                { status: 'dispensed', time: now, operator: dispenserId, label: '确认发药', remark: '药房确认发药' }
              ]
            }
            resolve(prescriptionData[index])
          } else {
            reject(new Error('发药确认失败：处方状态不正确'))
          }
        } catch (error) {
          reject(new Error('发药确认失败'))
        }
      }, 300)
    })
  },

  resubmitPrescription: (id, items, diagnosis, doctorId) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          const index = prescriptionData.findIndex(p => p.id === id)
          if (index !== -1 && prescriptionData[index].status === 'rejected') {
            const now = getCurrentTime()
            prescriptionData[index] = {
              ...prescriptionData[index],
              items,
              diagnosis,
              status: 'pending',
              updatedAt: now,
              resubmittedAt: now,
              resubmitCount: (prescriptionData[index].resubmitCount || 0) + 1,
              version: (prescriptionData[index].version || 1) + 1,
              auditorId: undefined,
              rejectedAt: undefined,
              rejectReason: undefined,
              rejectSuggestion: undefined,
              timeline: [
                ...prescriptionData[index].timeline,
                { status: 'pending', time: now, operator: doctorId, label: '重新提交', remark: '医生修改后重新提交审核' }
              ]
            }
            resolve(prescriptionData[index])
          } else {
            reject(new Error('重新提交失败：处方状态不正确'))
          }
        } catch (error) {
          reject(new Error('重新提交失败'))
        }
      }, 300)
    })
  },

  getInterventions: (prescriptionId = null) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          let result = [...interventionData]
          if (prescriptionId) {
            result = result.filter(i => i.prescriptionId === prescriptionId)
          }
          resolve(result)
        } catch (error) {
          reject(new Error('获取干预记录失败'))
        }
      }, 200)
    })
  },

  getStats: () => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          resolve({
            total: prescriptionData.length,
            pending: prescriptionData.filter(p => p.status === 'pending').length,
            approved: prescriptionData.filter(p => p.status === 'approved').length,
            rejected: prescriptionData.filter(p => p.status === 'rejected').length,
            dispensed: prescriptionData.filter(p => p.status === 'dispensed').length,
            interventions: interventionData.length
          })
        } catch (error) {
          reject(new Error('获取统计数据失败'))
        }
      }, 200)
    })
  },

  statusMap,
  appConfig,
  fallbackTexts
}
