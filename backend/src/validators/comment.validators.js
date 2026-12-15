import { z } from 'zod';

const commentContent = z.string().trim().min(1).max(2000);

export const createCommentSchema = z.object({ content: commentContent });
export const updateCommentSchema = z.object({ content: commentContent });
