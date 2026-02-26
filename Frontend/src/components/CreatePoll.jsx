import React, { useState } from 'react';
import { useWeb3 } from '../hooks/useWeb3';

const CreatePoll = ({ onSuccess, onCancel }) => {
  const { contract, isConnected } = useWeb3();
  const [formData, setFormData] = useState({
    question: '',
    description: '',
    options: ['', ''],
    duration: 1, 
    durationUnit: 'days'
  });
  const [isCreating, setIsCreating] = useState(false);
  const [errors, setErrors] = useState({});

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...formData.options];
    newOptions[index] = value;
    setFormData(prev => ({ ...prev, options: newOptions }));
  };

  const addOption = () => {
    if (formData.options.length < 10) {
      setFormData(prev => ({ ...prev, options: [...prev.options, ''] }));
    }
  };

  const removeOption = (index) => {
    if (formData.options.length > 2) {
      const newOptions = formData.options.filter((_, i) => i !== index);
      setFormData(prev => ({ ...prev, options: newOptions }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.question.trim()) newErrors.question = 'Question is required';
    else if (formData.question.length > 200) newErrors.question = 'Question must be less than 200 characters';
    
    if (formData.description.length > 500) newErrors.description = 'Description must be less than 500 characters';

    const validOptions = formData.options.filter(opt => opt.trim());
    if (validOptions.length < 2) newErrors.options = 'At least 2 options are required';
    else if (validOptions.some(opt => opt.length > 100)) newErrors.options = 'Each option must be less than 100 characters';

    if (formData.duration < 0.1 || formData.duration > 365) newErrors.duration = 'Duration must be between 0.1 and 365 days';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const calculateEndTime = () => {
    const now = Math.floor(Date.now() / 1000);
    let durationInSeconds;
    switch (formData.durationUnit) {
      case 'hours': durationInSeconds = formData.duration * 3600; break;
      case 'days': durationInSeconds = formData.duration * 86400; break;
      case 'weeks': durationInSeconds = formData.duration * 604800; break;
      default: durationInSeconds = formData.duration * 86400;
    }
    return now + Math.floor(durationInSeconds);
  };

  const getDurationInHours = () => {
    switch (formData.durationUnit) {
      case 'hours': return Math.floor(formData.duration);
      case 'days': return Math.floor(formData.duration * 24);
      case 'weeks': return Math.floor(formData.duration * 24 * 7);
      default: return Math.floor(formData.duration * 24);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsCreating(true);
    
    try {
      const validOptions = formData.options.filter(opt => opt.trim());
      const durationHours = getDurationInHours();
      const tx = await contract.createPoll(formData.question.trim(), validOptions.map(opt => opt.trim()), durationHours);
      
      await tx.wait();
      
      setFormData({ question: '', description: '', options: ['', ''], duration: 1, durationUnit: 'days' });
      onSuccess();
    } catch (error) {
      console.error('Error creating poll:', error);
      let errorMessage = 'Failed to create poll. ';
      if (error.code === 4001) errorMessage += 'Transaction was rejected.';
      else if (error.message.includes('insufficient funds')) errorMessage += 'Insufficient funds.';
      else errorMessage += 'Please try again.';
      alert(errorMessage);
    } finally {
      setIsCreating(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="flex justify-center py-20">
        <div className="glass-card p-8 text-center max-w-md w-full">
          <h2 className="text-2xl font-bold text-white mb-2">🔐 Connect Wallet</h2>
          <p className="text-slate-400">Please connect your wallet to create polls.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-8 flex items-center gap-4">
        <button onClick={onCancel} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 transition-colors">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        </button>
        <div>
          <h1 className="text-3xl font-bold text-white">Create New Poll</h1>
          <p className="text-slate-400">Deploy a decentralized poll to the blockchain</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="glass-card p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <label className="flex justify-between text-sm font-medium text-slate-300">
                <span>Poll Question <span className="text-rose-500">*</span></span>
                <span className="text-slate-500">{formData.question.length}/200</span>
              </label>
              <input
                type="text"
                className={`input-base ${errors.question ? 'border-rose-500/50 ring-rose-500/20' : ''}`}
                placeholder="What would you like to ask the community?"
                value={formData.question}
                onChange={(e) => handleInputChange('question', e.target.value)}
                maxLength={200}
              />
              {errors.question && <p className="text-rose-400 text-sm mt-1">{errors.question}</p>}
            </div>

            <div className="space-y-2">
              <label className="flex justify-between text-sm font-medium text-slate-300">
                <span>Description <span className="text-slate-500 font-normal">(Optional)</span></span>
                <span className="text-slate-500">{formData.description.length}/500</span>
              </label>
              <textarea
                className={`input-base resize-none ${errors.description ? 'border-rose-500/50' : ''}`}
                placeholder="Provide additional context..."
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                maxLength={500}
                rows={3}
              />
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-700/50">
              <label className="flex justify-between text-sm font-medium text-slate-300">
                <span>Poll Options <span className="text-rose-500">*</span></span>
                <span className="text-slate-500">{formData.options.filter(opt => opt.trim()).length}/10</span>
              </label>
              
              <div className="space-y-3">
                {formData.options.map((option, index) => (
                  <div key={index} className="flex gap-2 group">
                    <input
                      type="text"
                      className="input-base"
                      placeholder={`Option ${index + 1}`}
                      value={option}
                      onChange={(e) => handleOptionChange(index, e.target.value)}
                      maxLength={100}
                    />
                    {formData.options.length > 2 && (
                      <button 
                        type="button" 
                        className="px-4 bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 rounded-xl border border-slate-700 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                        onClick={() => removeOption(index)}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
              
              {formData.options.length < 10 && (
                <button type="button" className="text-sm font-medium text-blue-400 hover:text-blue-300 flex items-center gap-1 mt-2 transition-colors" onClick={addOption}>
                  <span>+</span> Add another option
                </button>
              )}
              {errors.options && <p className="text-rose-400 text-sm">{errors.options}</p>}
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-700/50">
              <label className="text-sm font-medium text-slate-300">Poll Duration <span className="text-rose-500">*</span></label>
              <div className="flex gap-4">
                <input
                  type="number"
                  className="input-base w-1/2"
                  value={formData.duration}
                  onChange={(e) => handleInputChange('duration', parseFloat(e.target.value) || 0)}
                  min="0.1" max="365" step="0.1"
                />
                <select
                  className="input-base w-1/2 appearance-none bg-[url('data:image/svg+xml;base64,PHN2ZyBmaWxsPSJub25lIiBoZWlnaHQ9IjI0IiBzdHJva2U9IiM5NGExYjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLXdpZHRoPSIyIiB2aWV3Qm94PSIwIDAgMjQgMjQiIHdpZHRoPSIyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cG9seWxpbmUgcG9pbnRzPSI2IDkgMTIgMTUgMTggOSIvPjwvc3ZnPg==')] bg-no-repeat bg-[position:right_1rem_center] pr-10"
                  value={formData.durationUnit}
                  onChange={(e) => handleInputChange('durationUnit', e.target.value)}
                >
                  <option value="hours" className="bg-slate-800">Hours</option>
                  <option value="days" className="bg-slate-800">Days</option>
                  <option value="weeks" className="bg-slate-800">Weeks</option>
                </select>
              </div>
              <p className="text-sm text-blue-400 bg-blue-500/10 px-3 py-2 rounded-lg inline-flex items-center gap-2">
                📅 Ends: {new Date(calculateEndTime() * 1000).toLocaleString()}
              </p>
              {errors.duration && <p className="text-rose-400 text-sm">{errors.duration}</p>}
            </div>

            <div className="pt-6 mt-6 border-t border-slate-700/50 flex justify-end gap-4">
              <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-primary" disabled={isCreating}>
                {isCreating ? <><div className="spinner"></div> Deploying...</> : '🚀 Deploy Poll'}
              </button>
            </div>
          </form>
        </div>

        {/* Live Preview */}
        <div className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider pl-2">Live Preview</h3>
            <div className="glass-card p-6 border-blue-500/20 bg-gradient-to-b from-slate-800/80 to-slate-900/80">
              <div className="flex justify-between items-center mb-4">
                <span className="status-badge status-active">🟢 Active</span>
              </div>
              <h3 className="text-xl font-bold text-white mb-2 break-words">
                {formData.question || <span className="text-slate-600">Your question here...</span>}
              </h3>
              {formData.description && (
                <p className="text-sm text-slate-400 mb-6 break-words">{formData.description}</p>
              )}
              
              <div className="space-y-3 mt-6">
                {formData.options.filter(opt => opt.trim()).length > 0 ? (
                  formData.options.filter(opt => opt.trim()).map((option, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-slate-900/50 border border-slate-700/50 flex items-center gap-3">
                      <div className="w-4 h-4 rounded-full border-2 border-slate-600"></div>
                      <span className="text-slate-300 truncate">{option}</span>
                    </div>
                  ))
                ) : (
                  <>
                    <div className="p-3 rounded-xl bg-slate-900/50 border border-slate-700/30 border-dashed text-slate-600">Option 1...</div>
                    <div className="p-3 rounded-xl bg-slate-900/50 border border-slate-700/30 border-dashed text-slate-600">Option 2...</div>
                  </>
                )}
              </div>
              <button className="w-full mt-6 py-2.5 rounded-xl font-semibold bg-slate-800 text-slate-500 cursor-not-allowed">
                Vote Now
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreatePoll;
