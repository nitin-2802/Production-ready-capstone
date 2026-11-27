import { Router } from 'express';
import db from '../db.js';
import { createApplicationSchema, formatZodError } from '../validation.js';

const router = Router();

router.post('/', (req, res) => {
  const parsed = createApplicationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please fix the highlighted errors and try again.',
        details: formatZodError(parsed.error),
      },
    });
  }

  const { internshipId, name, email, portfolioUrl } = parsed.data;

  const internship = db
    .prepare('SELECT id, title, applications_open, openings FROM internships WHERE id = ?')
    .get(internshipId);

  if (!internship) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: `Internship '${internshipId}' does not exist.`,
      },
    });
  }

  if (!internship.applications_open || internship.openings <= 0) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'APPLICATIONS_CLOSED',
        message: `Applications are currently closed for ${internship.title}.`,
      },
    });
  }

  try {
    const result = db
      .prepare(
        `INSERT INTO applications (internship_id, applicant_name, applicant_email, portfolio_url)
         VALUES (@internshipId, @name, @email, @portfolioUrl)`
      )
      .run({
        internshipId,
        name,
        email,
        portfolioUrl: portfolioUrl || null,
      });

    return res.status(201).json({
      success: true,
      data: {
        id: result.lastInsertRowid,
        internshipId,
        name,
        email,
        portfolioUrl: portfolioUrl || null,
      },
    });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({
        success: false,
        error: {
          code: 'DUPLICATE_APPLICATION',
          message: `You have already applied for ${internshipId} using this email.`,
        },
      });
    }
    throw err;
  }
});

export default router;
