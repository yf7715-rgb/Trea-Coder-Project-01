import { prescriptions, interventions, patients, medicines, doctors, pharmacists, statusMap } from '../data/mockData.js'

function generateId(prefix) {
  return prefix + Date.now().toString().slice(-6)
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

export const api = {
  getPrescriptions: (status = null) => {
    return new Promise(resolve => {
      setTimeout(() => {
        let result = [...prescriptions]
        if (status) {
          result = result.filter(p => p.status === status)
        }
        resolve(result)
      }, 300)
    })
  },

  getPrescription: (id) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const prescription = prescriptions.find(p => p.id === id)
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
      }, 200)
    })
  },

  getPatient: (id) => {
    return new Promise(resolve => {
      setTimeout(() => {
        resolve(patients.find(p => p.id === id))
      }, 100)
    })
  },

  getMedicine: (id) => {
    return new Promise(resolve => {
      setTimeout(() => {
        resolve(medicines.find(m => m.id === id))
      }, 100)
    })
  },

  getMedicines: () => {
    return new Promise(resolve => {
      setTimeout(() => {
        resolve([...medicines])
      }, 200)
    })
  },

  getDoctor: (id) => {
    return new Promise(resolve => {
      setTimeout(() => {
        resolve(doctors.find(d => d.id === id))
      }, 100)
    })
  },

  getPharmacist: (id) => {
    return new Promise(resolve => {
      setTimeout(() => {
        resolve(pharmacists.find(p => p.id === id))
      }, 100)
    })
  },

  approvePrescription: (id, pharmacistId, remark = '') => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const index = prescriptions.findIndex(p => p.id === id)
        if (index !== -1 && prescriptions[index].status === 'pending') {
          prescriptions[index] = {
            ...prescriptions[index],
            status: 'approved',
            auditorId: pharmacistId,
            approvedAt: getCurrentTime(),
            auditRemark: remark
          }
          resolve(prescriptions[index])
        } else {
          reject(new Error('审核失败'))
        }
      }, 300)
    })
  },

  rejectPrescription: (id, pharmacistId, reason, suggestion) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const index = prescriptions.findIndex(p => p.id === id)
        if (index !== -1 && prescriptions[index].status === 'pending') {
          prescriptions[index] = {
            ...prescriptions[index],
            status: 'rejected',
            auditorId: pharmacistId,
            rejectedAt: getCurrentTime(),
            rejectReason: reason
          }

          const newIntervention = {
            id: generateId('I'),
            prescriptionId: id,
            pharmacistId,
            type: 'reject',
            reason,
            suggestion,
            createdAt: getCurrentTime()
          }
          interventions.push(newIntervention)

          resolve({ prescription: prescriptions[index], intervention: newIntervention })
        } else {
          reject(new Error('退回失败'))
        }
      }, 300)
    })
  },

  dispensePrescription: (id, dispenserId) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const index = prescriptions.findIndex(p => p.id === id)
        if (index !== -1 && prescriptions[index].status === 'approved') {
          prescriptions[index] = {
            ...prescriptions[index],
            status: 'dispensed',
            dispenserId,
            dispensedAt: getCurrentTime()
          }
          resolve(prescriptions[index])
        } else {
          reject(new Error('发药确认失败'))
        }
      }, 300)
    })
  },

  updatePrescription: (id, items, diagnosis) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const index = prescriptions.findIndex(p => p.id === id)
        if (index !== -1) {
          prescriptions[index] = {
            ...prescriptions[index],
            items,
            diagnosis,
            status: 'pending',
            updatedAt: getCurrentTime()
          }
          resolve(prescriptions[index])
        } else {
          reject(new Error('更新失败'))
        }
      }, 300)
    })
  },

  getInterventions: (prescriptionId = null) => {
    return new Promise(resolve => {
      setTimeout(() => {
        let result = [...interventions]
        if (prescriptionId) {
          result = result.filter(i => i.prescriptionId === prescriptionId)
        }
        resolve(result)
      }, 200)
    })
  },

  getStats: () => {
    return new Promise(resolve => {
      setTimeout(() => {
        resolve({
          total: prescriptions.length,
          pending: prescriptions.filter(p => p.status === 'pending').length,
          approved: prescriptions.filter(p => p.status === 'approved').length,
          rejected: prescriptions.filter(p => p.status === 'rejected').length,
          dispensed: prescriptions.filter(p => p.status === 'dispensed').length,
          interventions: interventions.length
        })
      }, 200)
    })
  },

  statusMap
}
