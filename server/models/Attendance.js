import mongoose from 'mongoose'

export const VALID_ATTENDANCE_STATUSES = ['Present', 'Absent']

const attendanceHistorySchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: true
    },
    status: {
      type: String,
      enum: VALID_ATTENDANCE_STATUSES,
      required: true
    },
    note: {
      type: String,
      default: '',
      trim: true
    }
  },
  {
    _id: false
  }
)

const attendanceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    id: {
      type: Number,
      required: true
    },
    subject: {
      type: String,
      required: true,
      trim: true
    },
    code: {
      type: String,
      default: '',
      trim: true
    },
    targetPercentage: {
      type: Number,
      default: 75,
      min: 1,
      max: 100
    },
    totalClasses: {
      type: Number,
      default: 0,
      min: 0
    },
    attendedClasses: {
      type: Number,
      default: 0,
      min: 0
    },
    history: {
      type: [attendanceHistorySchema],
      default: []
    }
  },
  {
    versionKey: false,
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret._id
        delete ret.__v
        return ret
      }
    }
  }
)

// Compound unique index ensuring each user has their own sequential subject IDs
attendanceSchema.index({ userId: 1, id: 1 }, { unique: true })

export const Attendance =
  mongoose.models.Attendance || mongoose.model('Attendance', attendanceSchema)
export default Attendance

