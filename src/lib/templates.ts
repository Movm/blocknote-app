export type TemplateType = 'blank' | 'meeting-notes' | 'checklist';

export interface DocumentTemplate {
  id: TemplateType;
  name: string;
  description: string;
  icon: string;
  defaultTitle: string;
  content: string;
}

export const templates: DocumentTemplate[] = [
  {
    id: 'blank',
    name: 'Blank Document',
    description: 'Start with a blank page',
    icon: '📄',
    defaultTitle: 'New Document',
    content: '',
  },
  {
    id: 'meeting-notes',
    name: 'Meeting Notes',
    description: 'Template for meeting minutes',
    icon: '📝',
    defaultTitle: 'Meeting Notes',
    content: `<h1>Meeting Notes</h1><p><strong>Date:</strong> </p><p><strong>Attendees:</strong> </p><hr><h2>Agenda</h2><ol><li></li></ol><h2>Discussion</h2><p></p><h2>Action Items</h2><ul><li></li></ul><h2>Next Meeting</h2><p></p>`,
  },
  {
    id: 'checklist',
    name: 'Checklist',
    description: 'Task list with checkboxes',
    icon: '☑️',
    defaultTitle: 'New Checklist',
    content: `<h1>Checklist</h1><h2>To Do</h2><ul><li><input type="checkbox">Task 1</li><li><input type="checkbox">Task 2</li><li><input type="checkbox">Task 3</li></ul><h2>In Progress</h2><ul><li><input type="checkbox">Task 4</li></ul><h2>Done</h2><ul><li><input type="checkbox" checked>Task 5</li></ul>`,
  },
];

export function getTemplateContent(subtype: string): string {
  const template = templates.find((t) => t.id === subtype);
  return template?.content || '';
}
