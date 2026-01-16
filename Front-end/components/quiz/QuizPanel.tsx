'use client';

import { useState, useEffect } from 'react';
import { chatAPI, videoAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { FileQuestion, Loader, CheckCircle, XCircle, RotateCcw } from 'lucide-react';

interface QuizPanelProps {
  videoId: string;
}

export function QuizPanel({ videoId }: QuizPanelProps) {
  const [quiz, setQuiz] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [answers, setAnswers] = useState<{ [key: number]: string }>({});
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    checkExistingQuiz();
  }, [videoId]);

  const checkExistingQuiz = async () => {
    try {
      const response = await videoAPI.getQuiz(videoId);
      if (response.data.data.exists) {
        setQuiz({ questions: response.data.data.questions });
      }
    } catch (error) {
      console.error('Failed to check quiz:', error);
    }
  };

  const generateQuiz = async () => {
    setLoading(true);
    try {
      const response = await chatAPI.generateQuiz(videoId, 5);
      setQuiz(response.data.data);
      setAnswers({});
      setShowResults(false);
    } catch (error) {
      console.error('Failed to generate quiz:', error);
      alert('Không thể tạo quiz');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = () => {
    setShowResults(true);
  };

  const handleRetry = () => {
    setAnswers({});
    setShowResults(false);
  };

  // ✅ Helper: Lấy chữ cái tương ứng (A, B, C, D)
  const getOptionLetter = (index: number): string => {
    return String.fromCharCode(65 + index); // 65 = 'A' in ASCII
  };

  // ✅ Tính toán kết quả
  const calculateResults = () => {
    if (!quiz?.questions) return { correct: 0, incorrect: 0, unanswered: 0, total: 0 };

    let correct = 0;
    let incorrect = 0;
    let unanswered = 0;

    quiz.questions.forEach((q: any, i: number) => {
      const userAnswer = answers[i];
      
      if (userAnswer === undefined) {
        unanswered++;
      } else {
        // ✅ So sánh với correctAnswer (A, B, C, D)
        const selectedOptionIndex = q.options.indexOf(userAnswer);
        const selectedLetter = getOptionLetter(selectedOptionIndex);
        
        if (selectedLetter === q.correctAnswer) {
          correct++;
        } else {
          incorrect++;
        }
      }
    });

    return {
      correct,
      incorrect,
      unanswered,
      total: quiz.questions.length,
    };
  };

  const results = calculateResults();

  return (
    <div>
      {!quiz ? (
        <div className="text-center py-8">
          <FileQuestion className="w-12 h-12 mx-auto text-gray-300 mb-3" />
          <p className="text-gray-600 mb-4">Chưa có quiz cho video này</p>
          <Button onClick={generateQuiz} disabled={loading} className="gap-2">
            {loading ? (
              <>
                <Loader className="w-4 h-4 animate-spin" />
                Đang tạo...
              </>
            ) : (
              <>
                <FileQuestion className="w-4 h-4" />
                Tạo Quiz
              </>
            )}
          </Button>
        </div>
      ) : (
        <div>
          {/* Header với kết quả */}
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold">❓ Câu hỏi trắc nghiệm</h3>
            
            {showResults && (
              <div className="flex items-center gap-2">
                <div className="text-sm space-y-1">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="font-medium text-green-700">
                      Đúng: {results.correct}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-red-600" />
                    <span className="font-medium text-red-700">
                      Sai: {results.incorrect}
                    </span>
                  </div>
                  {results.unanswered > 0 && (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full bg-gray-400" />
                      <span className="font-medium text-gray-600">
                        Chưa trả lời: {results.unanswered}
                      </span>
                    </div>
                  )}
                </div>
                
                <div className="text-center px-4 py-2 bg-blue-100 text-blue-800 rounded-lg">
                  <div className="text-2xl font-bold">
                    {results.correct}/{results.total}
                  </div>
                  <div className="text-xs">
                    {Math.round((results.correct / results.total) * 100)}%
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Câu hỏi */}
          <div className="space-y-4">
            {quiz.questions.map((q: any, i: number) => {
              const userAnswer = answers[i];
              const isAnswered = userAnswer !== undefined;
              
              // ✅ Tìm index của đáp án đúng từ correctAnswer (A, B, C, D)
              const correctAnswerIndex = q.correctAnswer.charCodeAt(0) - 65; // 'A' -> 0, 'B' -> 1, etc.
              const correctAnswerText = q.options[correctAnswerIndex];
              
              // ✅ Kiểm tra user có chọn đúng không
              const isCorrectAnswer = userAnswer === correctAnswerText;

              return (
                <div key={i} className="border rounded-lg p-4 bg-gray-50">
                  {/* Question header with status */}
                  <div className="flex items-start justify-between mb-3">
                    <p className="font-medium flex-1">
                      {i + 1}. {q.question}
                    </p>
                    
                    {showResults && (
                      <div className="ml-2">
                        {!isAnswered ? (
                          <div className="w-6 h-6 rounded-full bg-gray-400 flex items-center justify-center">
                            <span className="text-white text-xs font-bold">?</span>
                          </div>
                        ) : isCorrectAnswer ? (
                          <CheckCircle className="w-6 h-6 text-green-600" />
                        ) : (
                          <XCircle className="w-6 h-6 text-red-600" />
                        )}
                      </div>
                    )}
                  </div>

                  {/* Options */}
                  <div className="space-y-2">
                    {q.options.map((opt: string, j: number) => {
                      const optionLetter = getOptionLetter(j);
                      const isSelected = userAnswer === opt;
                      const isCorrect = opt === correctAnswerText; // ✅ So sánh với text đáp án đúng
                      
                      // Hiển thị trạng thái sau khi nộp bài
                      let bgColor = 'bg-white';
                      let borderColor = 'border-gray-200';
                      let icon = null;

                      if (showResults) {
                        if (isCorrect) {
                          // Đáp án đúng luôn hiển thị màu xanh
                          bgColor = 'bg-green-100';
                          borderColor = 'border-green-500';
                          icon = <CheckCircle className="w-4 h-4 text-green-600" />;
                        } else if (isSelected && !isCorrect) {
                          // Đáp án người dùng chọn sai
                          bgColor = 'bg-red-100';
                          borderColor = 'border-red-500';
                          icon = <XCircle className="w-4 h-4 text-red-600" />;
                        }
                      } else if (isSelected) {
                        // Đang làm bài
                        bgColor = 'bg-blue-50';
                        borderColor = 'border-blue-500';
                      }

                      return (
                        <button
                          key={j}
                          onClick={() => !showResults && setAnswers({ ...answers, [i]: opt })}
                          disabled={showResults}
                          className={`w-full text-left p-3 rounded border text-sm transition ${bgColor} ${borderColor} ${
                            !showResults && 'hover:bg-gray-100'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {/* Show option letter */}
                            <span className="font-semibold text-gray-700 min-w-[20px]">
                              {optionLetter}.
                            </span>
                            
                            {icon}
                            
                            <span className="flex-1">{opt}</span>
                            
                            {showResults && isCorrect && (
                              <span className="text-xs text-green-700 font-medium">
                                Đáp án đúng
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Explanation */}
                  {showResults && q.explanation && (
                    <div className="mt-3 p-3 bg-blue-50 rounded border border-blue-200">
                      <div className="flex items-start gap-2">
                        <span className="text-blue-600 font-medium text-sm">💡</span>
                        <div className="flex-1">
                          <p className="text-xs font-medium text-blue-900 mb-1">
                            Giải thích:
                          </p>
                          <p className="text-xs text-blue-800">{q.explanation}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Actions */}
          <div className="mt-6 space-y-2">
            {!showResults ? (
              <Button 
                onClick={handleSubmit} 
                className="w-full" 
                size="lg"
                disabled={Object.keys(answers).length === 0}
              >
                Nộp bài ({Object.keys(answers).length}/{quiz.questions.length} câu)
              </Button>
            ) : (
              <div className="space-y-2">
                {/* Summary card */}
                <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 border border-blue-200">
                  <h4 className="font-semibold text-gray-900 mb-3">📊 Kết quả chi tiết</h4>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="bg-white rounded-lg p-3 border border-green-200">
                      <CheckCircle className="w-6 h-6 text-green-600 mx-auto mb-1" />
                      <div className="text-2xl font-bold text-green-700">{results.correct}</div>
                      <div className="text-xs text-gray-600">Đúng</div>
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-red-200">
                      <XCircle className="w-6 h-6 text-red-600 mx-auto mb-1" />
                      <div className="text-2xl font-bold text-red-700">{results.incorrect}</div>
                      <div className="text-xs text-gray-600">Sai</div>
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-gray-200">
                      <div className="w-6 h-6 rounded-full bg-gray-400 mx-auto mb-1" />
                      <div className="text-2xl font-bold text-gray-700">{results.unanswered}</div>
                      <div className="text-xs text-gray-600">Bỏ qua</div>
                    </div>
                  </div>
                  
                  <div className="mt-3 pt-3 border-t border-blue-200">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-700">Tỷ lệ đúng:</span>
                      <span className="text-lg font-bold text-blue-700">
                        {Math.round((results.correct / results.total) * 100)}%
                      </span>
                    </div>
                  </div>
                </div>

                <Button 
                  onClick={handleRetry} 
                  variant="outline" 
                  className="w-full gap-2"
                  size="lg"
                >
                  <RotateCcw className="w-4 h-4" />
                  Làm lại
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
