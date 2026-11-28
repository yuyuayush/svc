import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['direct', 'group'],
      required: true,
    },
    name: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    // Sorted pair "<userId1>_<userId2>" for 1-on-1 chats so we never create duplicates.
    directKey: {
      type: String,
      unique: true,
      sparse: true,
    },
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    lastMessage: {
      text: { type: String, default: '' },
      senderName: { type: String, default: '' },
      createdAt: { type: Date },
    },
  },
  { timestamps: true }
);

conversationSchema.index({ members: 1, updatedAt: -1 });

export const Conversation = mongoose.model('Conversation', conversationSchema);
