import React, { useState } from 'react';
import { useWeb3 } from '../hooks/useWeb3';
import '../style/CreatePoll.css';

const CreatePoll = ({ onSuccess }) => {
  const { contract, isConnected } = useWeb3();
  const [formData, setFormData] = useState({
    question: '',
    description: '',
    options: ['', ''],
    duration: 1, // default 1 hari
    durationUnit: 'days'
  });
  const [isCreating, setIsCreating] = useState(false);
  const [errors, setErrors] = useState({});

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...formData.options];
    newOptions[index] = value;
    setFormData(prev => ({
      ...prev,
      options: newOptions
    }));
  };

  const addOption = () => {
    if (formData.options.length < 10) {
      setFormData(prev => ({
        ...prev,
        options: [...prev.options, '']
      }));
    }
  };

  const removeOption = (index) => {
    if (formData.options.length > 2) {
      const newOptions = formData.options.filter((_, i) => i !== index);
      setFormData(prev => ({
        ...prev,
        options: newOptions
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.question.trim()) {
      newErrors.question = 'Question is required';
    } else if (formData.question.length > 200) {
      newErrors.question = 'Question must be less than 200 characters';
    }

    if (formData.description.length > 500) {
      newErrors.description = 'Description must be less than 500 characters';
    }

    const validOptions = formData.options.filter(opt => opt.trim());
    if (validOptions.length < 2) {
      newErrors.options = 'At least 2 options are required';
    } else if (validOptions.some(opt => opt.length > 100)) {
      newErrors.options = 'Each option must be less than 100 characters';
    }

    if (formData.duration < 0.1 || formData.duration > 365) {
      newErrors.duration = 'Duration must be between 0.1 and 365 days';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // 🔹 Hitung endTime untuk preview UI
  const calculateEndTime = () => {
    const now = Math.floor(Date.now() / 1000);
    let durationInSeconds;
    
    switch (formData.durationUnit) {
      case 'hours':
        durationInSeconds = formData.duration * 3600;
        break;
      case 'days':
        durationInSeconds = formData.duration * 86400;
        break;
      case 'weeks':
        durationInSeconds = formData.duration * 604800;
        break;
      default:
        durationInSeconds = formData.duration * 86400;
    }
    
    return now + Math.floor(durationInSeconds);
  };

  // 🔹 Convert durasi ke jam untuk kontrak
  const getDurationInHours = () => {
    switch (formData.durationUnit) {
      case 'hours':
        return Math.floor(formData.duration);
      case 'days':
        return Math.floor(formData.duration * 24);
      case 'weeks':
        return Math.floor(formData.duration * 24 * 7);
      default:
        return Math.floor(formData.duration * 24);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setIsCreating(true);
    
    try {
      const validOptions = formData.options.filter(opt => opt.trim());
      const durationHours = getDurationInHours();

      // ✅ Panggil kontrak sesuai ABI (3 argumen)
      const tx = await contract.createPoll(
        formData.question.trim(),
        validOptions.map(opt => opt.trim()),
        durationHours
      );
      
      console.log('Transaction sent:', tx.hash);
      
      const receipt = await tx.wait();
      console.log('Transaction mined:', receipt);
      
      // Reset form
      setFormData({
        question: '',
        description: '',
        options: ['', ''],
        duration: 1,
        durationUnit: 'days'
      });
      
      alert('🎉 Poll created successfully!');
      onSuccess();
      
    } catch (error) {
      console.error('Error creating poll:', error);
      
      let errorMessage = 'Failed to create poll. ';
      if (error.code === 4001) {
        errorMessage += 'Transaction was rejected by user.';
      } else if (error.code === -32603) {
        errorMessage += 'Internal error. Please try again.';
      } else if (error.message.includes('insufficient funds')) {
        errorMessage += 'Insufficient funds for gas fees.';
      } else {
        errorMessage += 'Please try again.';
      }
      
      alert(errorMessage);
    } finally {
      setIsCreating(false);
    }
  };

  const getEstimatedEndTime = () => {
    const endTime = calculateEndTime();
    return new Date(endTime * 1000).toLocaleString();
  };

  if (!isConnected) {
    return (
      <div className="create-poll">
        <div className="connect-prompt">
          <h2>🔐 Connect Wallet Required</h2>
          <p>Please connect your wallet to create polls.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="create-poll">
      <div className="create-poll-container">
        <div className="form-header">
          <h2>📝 Create New Poll</h2>
          <p>Create a decentralized poll for community voting</p>
        </div>

        <form onSubmit={handleSubmit} className="poll-form">
          {/* Question */}
          <div className="form-group">
            <label className="form-label">
              Poll Question *
              <span className="char-count">{formData.question.length}/200</span>
            </label>
            <input
              type="text"
              className={`form-input ${errors.question ? 'error' : ''}`}
              placeholder="What would you like to ask?"
              value={formData.question}
              onChange={(e) => handleInputChange('question', e.target.value)}
              maxLength={200}
            />
            {errors.question && <span className="error-message">{errors.question}</span>}
          </div>

          {/* Description */}
          <div className="form-group">
            <label className="form-label">
              Description (Optional)
              <span className="char-count">{formData.description.length}/500</span>
            </label>
            <textarea
              className={`form-textarea ${errors.description ? 'error' : ''}`}
              placeholder="Provide additional context or details..."
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              maxLength={500}
              rows={3}
            />
            {errors.description && <span className="error-message">{errors.description}</span>}
          </div>

          {/* Options */}
          <div className="form-group">
            <label className="form-label">
              Poll Options *
              <span className="info-text">({formData.options.filter(opt => opt.trim()).length}/10 options)</span>
            </label>
            
            <div className="options-container">
              {formData.options.map((option, index) => (
                <div key={index} className="option-input-group">
                  <input
                    type="text"
                    className="form-input option-input"
                    placeholder={`Option ${index + 1}`}
                    value={option}
                    onChange={(e) => handleOptionChange(index, e.target.value)}
                    maxLength={100}
                  />
                  {formData.options.length > 2 && (
                    <button type="button" className="remove-option-btn" onClick={() => removeOption(index)}>
                      ❌
                    </button>
                  )}
                </div>
              ))}
            </div>
            
            {formData.options.length < 10 && (
              <button type="button" className="add-option-btn" onClick={addOption}>
                ➕ Add Option
              </button>
            )}
            
            {errors.options && <span className="error-message">{errors.options}</span>}
          </div>

          {/* Duration */}
          <div className="form-group">
            <label className="form-label">Poll Duration *</label>
            <div className="duration-inputs">
              <input
                type="number"
                className={`form-input duration-input ${errors.duration ? 'error' : ''}`}
                value={formData.duration}
                onChange={(e) => handleInputChange('duration', parseFloat(e.target.value) || 0)}
                min="0.1"
                max="365"
                step="0.1"
              />
              <select
                className="form-select"
                value={formData.durationUnit}
                onChange={(e) => handleInputChange('durationUnit', e.target.value)}
              >
                <option value="hours">Hours</option>
                <option value="days">Days</option>
                <option value="weeks">Weeks</option>
              </select>
            </div>
            
            <div className="estimated-end">
              <span className="info-text">📅 Poll will end: {getEstimatedEndTime()}</span>
            </div>
            
            {errors.duration && <span className="error-message">{errors.duration}</span>}
          </div>

          {/* Submit */}
          <div className="form-actions">
            <button type="submit" className="submit-btn" disabled={isCreating}>
              {isCreating ? (
                <>
                  <div className="loading-spinner-small"></div>
                  Creating Poll...
                </>
              ) : (
                '🚀 Create Poll'
              )}
            </button>
          </div>
        </form>

        {/* Preview */}
        <div className="poll-preview">
          <h3>📋 Preview</h3>
          <div className="preview-card">
            <div className="preview-question">
              {formData.question || 'Your poll question will appear here...'}
            </div>
            {formData.description && <div className="preview-description">{formData.description}</div>}
            <div className="preview-options">
              {formData.options.filter(opt => opt.trim()).map((option, index) => (
                <div key={index} className="preview-option">
                  <span className="option-bullet">•</span> {option}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreatePoll;
