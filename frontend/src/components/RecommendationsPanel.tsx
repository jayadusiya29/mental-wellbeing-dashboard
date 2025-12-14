import React, { useState, useEffect } from 'react';
import { RecommendationService } from '../services/api';
import { Recommendation } from '../types';

interface RecommendationsPanelProps {
  className?: string;
  maxRecommendations?: number;
  showGenerateButton?: boolean;
  autoGenerate?: boolean;
}

interface RecommendationCardProps {
  recommendation: Recommendation;
  onPriorityUpdate?: (id: number, priority: number) => void;
  onDelete?: (id: number) => void;
}

const RecommendationCard: React.FC<RecommendationCardProps> = ({
  recommendation,
  onPriorityUpdate,
  onDelete
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [newPriority, setNewPriority] = useState(recommendation.priority);

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'usage_reduction':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'timing':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'behavior_change':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'usage_reduction':
        return 'Usage Reduction';
      case 'timing':
        return 'Timing';
      case 'behavior_change':
        return 'Behavior Change';
      default:
        return category;
    }
  };

  const getPriorityColor = (priority: number) => {
    if (priority >= 8) return 'text-red-600 font-bold';
    if (priority >= 6) return 'text-orange-600 font-semibold';
    if (priority >= 4) return 'text-yellow-600';
    return 'text-gray-600';
  };

  const handlePrioritySubmit = async () => {
    if (onPriorityUpdate && newPriority !== recommendation.priority) {
      await onPriorityUpdate(recommendation.id, newPriority);
    }
    setIsEditing(false);
  };

  const handleDelete = async () => {
    if (onDelete && window.confirm('Are you sure you want to delete this recommendation?')) {
      await onDelete(recommendation.id);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200 hover:shadow-lg transition-shadow">
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2">
          <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getCategoryColor(recommendation.category)}`}>
            {getCategoryLabel(recommendation.category)}
          </span>
          <div className="flex items-center gap-1">
            <span className="text-xs text-gray-500">Priority:</span>
            {isEditing ? (
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={newPriority}
                  onChange={(e) => setNewPriority(parseInt(e.target.value))}
                  className="w-12 px-1 py-0.5 text-xs border rounded"
                />
                <button
                  onClick={handlePrioritySubmit}
                  className="text-xs text-green-600 hover:text-green-800"
                >
                  ✓
                </button>
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setNewPriority(recommendation.priority);
                  }}
                  className="text-xs text-red-600 hover:text-red-800"
                >
                  ✕
                </button>
              </div>
            ) : (
              <span
                className={`text-xs cursor-pointer hover:underline ${getPriorityColor(recommendation.priority)}`}
                onClick={() => setIsEditing(true)}
              >
                {recommendation.priority}/10
              </span>
            )}
          </div>
        </div>
        <button
          onClick={handleDelete}
          className="text-gray-400 hover:text-red-600 transition-colors"
          title="Delete recommendation"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <h3 className="text-lg font-semibold text-gray-900 mb-2">
        {recommendation.title}
      </h3>

      <p className="text-gray-700 mb-3 leading-relaxed">
        {recommendation.description}
      </p>

      <div className="space-y-2">
        <div className="flex items-start gap-2">
          <span className="text-sm font-medium text-gray-600 min-w-fit">Target:</span>
          <span className="text-sm text-gray-800">{recommendation.targetMetric}</span>
        </div>
        <div className="flex items-start gap-2">
          <span className="text-sm font-medium text-gray-600 min-w-fit">Impact:</span>
          <span className="text-sm text-gray-800">{recommendation.expectedImpact}</span>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-gray-100">
        <span className="text-xs text-gray-500">
          Generated on {new Date(recommendation.generatedAt).toLocaleDateString()}
        </span>
      </div>
    </div>
  );
};

const RecommendationsPanel: React.FC<RecommendationsPanelProps> = ({
  className = '',
  maxRecommendations = 10,
  showGenerateButton = true,
  autoGenerate = false
}) => {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [filter, setFilter] = useState<'all' | 'usage_reduction' | 'timing' | 'behavior_change'>('all');

  useEffect(() => {
    loadRecommendations();
    if (autoGenerate) {
      handleGenerateRecommendations();
    }
  }, [autoGenerate]);

  const loadRecommendations = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await RecommendationService.getRecommendations({
        limit: maxRecommendations
      });
      setRecommendations(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load recommendations');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateRecommendations = async () => {
    try {
      setGenerating(true);
      setError(null);
      const result = await RecommendationService.generateRecommendations(30);
      setRecommendations(result.recommendations);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate recommendations');
    } finally {
      setGenerating(false);
    }
  };

  const handlePriorityUpdate = async (id: number, priority: number) => {
    try {
      const updatedRecommendation = await RecommendationService.updateRecommendationPriority(id, priority);
      setRecommendations(prev =>
        prev.map(rec => rec.id === id ? updatedRecommendation : rec)
          .sort((a, b) => b.priority - a.priority)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update priority');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await RecommendationService.deleteRecommendation(id);
      setRecommendations(prev => prev.filter(rec => rec.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete recommendation');
    }
  };

  const filteredRecommendations = recommendations.filter(rec =>
    filter === 'all' || rec.category === filter
  );

  if (loading) {
    return (
      <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-20 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-gray-900">
          Personalized Recommendations
        </h2>
        {showGenerateButton && (
          <button
            onClick={handleGenerateRecommendations}
            disabled={generating}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {generating ? 'Generating...' : 'Generate New'}
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded-lg">
          {error}
        </div>
      )}

      {recommendations.length > 0 && (
        <div className="mb-4">
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-full text-sm transition-colors ${
                filter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              All ({recommendations.length})
            </button>
            {['usage_reduction', 'timing', 'behavior_change'].map(category => {
              const count = recommendations.filter(rec => rec.category === category).length;
              if (count === 0) return null;
              
              return (
                <button
                  key={category}
                  onClick={() => setFilter(category as any)}
                  className={`px-3 py-1 rounded-full text-sm transition-colors ${
                    filter === category
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {category.replace('_', ' ')} ({count})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {filteredRecommendations.length === 0 ? (
        <div className="text-center py-8">
          <div className="text-gray-400 mb-2">
            <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          </div>
          <p className="text-gray-600 mb-4">
            {recommendations.length === 0
              ? 'No recommendations available yet.'
              : 'No recommendations match the selected filter.'}
          </p>
          {recommendations.length === 0 && showGenerateButton && (
            <button
              onClick={handleGenerateRecommendations}
              disabled={generating}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {generating ? 'Generating...' : 'Generate Recommendations'}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRecommendations.map(recommendation => (
            <RecommendationCard
              key={recommendation.id}
              recommendation={recommendation}
              onPriorityUpdate={handlePriorityUpdate}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default RecommendationsPanel;