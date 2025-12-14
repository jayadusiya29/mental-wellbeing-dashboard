import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { MoodEntryForm } from './MoodEntryForm';
import { MoodService } from '../services/api';

// Mock the MoodService
vi.mock('../services/api');
const mockMoodService = vi.mocked(MoodService);

describe('MoodEntryForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders form elements correctly', () => {
    render(<MoodEntryForm />);
    
    expect(screen.getByText('Add Mood Entry')).toBeInTheDocument();
    expect(screen.getByLabelText(/Date/i)).toBeInTheDocument();
    expect(screen.getByText(/Mood Score:/i)).toBeInTheDocument();
    expect(screen.getByText(/Contributing Factors/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Notes/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Save Entry/i })).toBeInTheDocument();
  });

  it('displays mood score label correctly', () => {
    render(<MoodEntryForm />);
    
    // Default mood score should be 5 - Okay
    expect(screen.getByText(/Mood Score: 5 - Okay/i)).toBeInTheDocument();
  });

  it('updates mood score when slider changes', () => {
    render(<MoodEntryForm />);
    
    const slider = screen.getByRole('slider');
    fireEvent.change(slider, { target: { value: '8' } });
    
    expect(screen.getByText(/Mood Score: 8 - Very Good/i)).toBeInTheDocument();
  });

  it('allows selecting contributing factors', () => {
    render(<MoodEntryForm />);
    
    const exerciseButton = screen.getByRole('button', { name: /Exercise/i });
    fireEvent.click(exerciseButton);
    
    // Button should change appearance when selected (check if it's in the selected factors list)
    expect(screen.getAllByText('Exercise')).toHaveLength(2); // One in button, one in selected list
    // Verify it appears in the selected factors section
    expect(screen.getByText('Selected factors:')).toBeInTheDocument();
  });

  it('allows adding custom factors', () => {
    render(<MoodEntryForm />);
    
    const customInput = screen.getByPlaceholderText(/Add custom factor/i);
    const addButton = screen.getByRole('button', { name: /Add/i });
    
    fireEvent.change(customInput, { target: { value: 'Custom Factor' } });
    fireEvent.click(addButton);
    
    expect(screen.getByText('Custom Factor')).toBeInTheDocument();
  });

  it('shows character count for notes', () => {
    render(<MoodEntryForm />);
    
    const notesTextarea = screen.getByLabelText(/Notes/i);
    fireEvent.change(notesTextarea, { target: { value: 'Test note' } });
    
    expect(screen.getByText('9/1000 characters')).toBeInTheDocument();
  });

  it('calls onSuccess when form is submitted successfully', async () => {
    const mockOnSuccess = vi.fn();
    const mockMoodEntry = {
      id: 1,
      userId: 1,
      date: new Date(),
      moodScore: 8,
      notes: 'Great day!',
      factors: ['Exercise'],
      createdAt: new Date(),
      updatedAt: new Date()
    };

    mockMoodService.createMoodEntry.mockResolvedValue(mockMoodEntry);

    render(<MoodEntryForm onSuccess={mockOnSuccess} />);
    
    // Fill out the form
    const slider = screen.getByRole('slider');
    fireEvent.change(slider, { target: { value: '8' } });
    
    const notesTextarea = screen.getByLabelText(/Notes/i);
    fireEvent.change(notesTextarea, { target: { value: 'Great day!' } });
    
    const exerciseButton = screen.getByRole('button', { name: /Exercise/i });
    fireEvent.click(exerciseButton);
    
    // Submit the form
    const submitButton = screen.getByRole('button', { name: /Save Entry/i });
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(mockOnSuccess).toHaveBeenCalledWith(mockMoodEntry);
    });
  });

  it('displays error message when submission fails', async () => {
    mockMoodService.createMoodEntry.mockRejectedValue(new Error('Network error'));

    render(<MoodEntryForm />);
    
    const submitButton = screen.getByRole('button', { name: /Save Entry/i });
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });
  });

  it('shows update mode when editing existing entry', () => {
    const existingEntry = {
      id: 1,
      userId: 1,
      date: new Date('2024-01-15'),
      moodScore: 7,
      notes: 'Good day',
      factors: ['Exercise', 'Good sleep'],
      createdAt: new Date(),
      updatedAt: new Date()
    };

    render(<MoodEntryForm existingEntry={existingEntry} />);
    
    expect(screen.getByText('Update Mood Entry')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Update Entry/i })).toBeInTheDocument();
    expect(screen.getByText(/Mood Score: 7 - Good/i)).toBeInTheDocument();
  });
});