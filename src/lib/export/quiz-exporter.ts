import { Workflow } from '../../types/workflow';

/**
 * Platinum Quiz Exporter (Knowt Hub)
 * Formats AI-generated quizzes for external study platforms (Quizlet, Knowt, etc.)
 */

export const QuizExporter = {
    /**
     * Generate a CSV blob for Quizlet import.
     * Format: Question, Answer, Context
     */
    toQuizletCsv(workflow: Workflow): Blob {
        const rows = [
            ['Question', 'Answer', 'Step Reference'].join(',')
        ];

        workflow.steps.forEach((step, index) => {
            if (step.quiz) {
                const question = `"${step.quiz.question.replace(/"/g, '""')}"`;
                const answer = `"${step.quiz.options[step.quiz.answerIndex].replace(/"/g, '""')}"`;
                const reference = `"Step ${index + 1}: ${step.title.replace(/"/g, '""')}"`;
                
                rows.push([question, answer, reference].join(','));
            }
        });

        const csvContent = rows.join('\n');
        return new Blob([csvContent], { type: 'text/csv' });
    }
};
