'use client'

import { useState, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  FiPlus,
  FiArrowRight,
  FiUsers,
  FiMessageSquare,
  FiMap,
  FiCheckCircle,
  FiBookOpen,
  FiLoader,
  FiAlertCircle,
  FiChevronDown,
  FiChevronUp,
  FiTrash2,
  FiDownload
} from 'react-icons/fi'

// Agent IDs
const AGENT_IDS = {
  CHANGE_COORDINATOR: '6985ed46066953caa6fbe4c7',
  STAKEHOLDER_ANALYSIS: '6985ecb766b6286f07637d63',
  COMMUNICATION_STRATEGY: '6985ecd533b95e84ec5da435',
  ROADMAP_BUILDER: '6985ecf42f25e125ce1d33be',
  ALIGNMENT_CHECK: '6985ed0d2f25e125ce1d33c0',
  REFLECTION_GUIDE: '6985ed26174878664fcfee9f'
}

// TypeScript interfaces from actual test responses
interface StakeholderGroup {
  group_name: string
  impact_level: string
  size: string
  resistance_level: string
  emotional_dynamics: string
  political_considerations: string
  adkar_readiness: {
    awareness: string
    desire: string
    knowledge: string
    ability: string
    reinforcement: string
  }
  bridges_stage: string
  key_concerns: string[]
}

interface StakeholderAnalysis {
  stakeholder_groups: StakeholderGroup[]
  overall_resistance_assessment: string
  critical_influencers: string[]
}

interface CommunicationStrategy {
  stakeholder_group: string
  key_messages: string[]
  tone: string
  recommended_channels: string[]
  timing: string
  frequency: string
  messengers: string[]
  example_message: string
}

interface RoadmapStage {
  stage_number: string
  stage_name: string
  kotter_step: string
  duration: string
  key_activities: string[]
  milestones: string[]
  success_criteria: string[]
  dependencies: string[]
  critical_path: boolean
}

interface MisalignmentRisk {
  risk_area: string
  severity: string
  description: string
  potential_impact: string
  mitigation_approach: string
}

interface VerificationQuestion {
  stage: string
  questions: string[]
  checkpoint_timing: string
}

interface SuccessMetric {
  metric_name: string
  metric_type: string
  target: string
  measurement_method: string
  measurement_frequency: string
}

interface ReflectionPrompt {
  timing: string
  audience: string
  questions: string[]
  reflection_focus: string
}

interface Initiative {
  id: string
  name: string
  changeType: string
  orgSize: string
  timeline: string
  objectives: string
  stakeholders: {
    role: string
    size: string
    sentiment: number
  }[]
  createdAt: string
  lastUpdated: string
  results?: {
    stakeholderAnalysis?: StakeholderAnalysis
    communicationStrategies?: CommunicationStrategy[]
    roadmapStages?: RoadmapStage[]
    alignmentRisks?: MisalignmentRisk[]
    reflectionData?: {
      success_metrics: SuccessMetric[]
      reflection_prompts: ReflectionPrompt[]
    }
    coordinatorSummary?: string
  }
}

export default function Home() {
  const [view, setView] = useState<'dashboard' | 'new' | 'results'>('dashboard')
  const [initiatives, setInitiatives] = useState<Initiative[]>([])
  const [currentInitiative, setCurrentInitiative] = useState<Initiative | null>(null)
  const [activeTab, setActiveTab] = useState<'stakeholders' | 'communications' | 'roadmap' | 'alignment' | 'reflection'>('stakeholders')

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    changeType: 'Digital Transformation',
    orgSize: '',
    timeline: '',
    objectives: '',
    stakeholders: [{ role: '', size: '', sentiment: 50 }]
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load initiatives from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('change-navigator-initiatives')
    if (stored) {
      setInitiatives(JSON.parse(stored))
    }
  }, [])

  // Save initiatives to localStorage
  const saveInitiatives = (newInitiatives: Initiative[]) => {
    setInitiatives(newInitiatives)
    localStorage.setItem('change-navigator-initiatives', JSON.stringify(newInitiatives))
  }

  const handleCreateInitiative = async () => {
    if (!formData.name || !formData.orgSize || !formData.timeline || !formData.objectives) {
      setError('Please fill in all required fields')
      return
    }

    setLoading(true)
    setError(null)

    try {
      // Create initiative object
      const newInitiative: Initiative = {
        id: Date.now().toString(),
        name: formData.name,
        changeType: formData.changeType,
        orgSize: formData.orgSize,
        timeline: formData.timeline,
        objectives: formData.objectives,
        stakeholders: formData.stakeholders.filter(s => s.role && s.size),
        createdAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString()
      }

      // Prepare message for Change Coordinator
      const stakeholderDesc = newInitiative.stakeholders
        .map(s => `${s.role} (${s.size} people, sentiment: ${s.sentiment}/100)`)
        .join(', ')

      const message = `We are implementing a ${newInitiative.changeType} at our ${newInitiative.orgSize}-person organization. Timeline: ${newInitiative.timeline}. Objectives: ${newInitiative.objectives}. Stakeholder groups: ${stakeholderDesc}. Please create a comprehensive change plan.`

      // Call Change Coordinator Agent
      const result = await callAIAgent(message, AGENT_IDS.CHANGE_COORDINATOR)

      if (result.success && result.response.status === 'success') {
        // Store the coordinator summary
        newInitiative.results = {
          coordinatorSummary: result.response.result.raw_text || result.response.message || 'Plan created successfully'
        }
      }

      // Save and navigate to results
      const updatedInitiatives = [...initiatives, newInitiative]
      saveInitiatives(updatedInitiatives)
      setCurrentInitiative(newInitiative)
      setView('results')

      // Reset form
      setFormData({
        name: '',
        changeType: 'Digital Transformation',
        orgSize: '',
        timeline: '',
        objectives: '',
        stakeholders: [{ role: '', size: '', sentiment: 50 }]
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create initiative')
    } finally {
      setLoading(false)
    }
  }

  const loadInitiativeResults = async (initiative: Initiative) => {
    setCurrentInitiative(initiative)
    setLoading(true)
    setError(null)

    try {
      // If we don't have detailed results, fetch them
      if (!initiative.results?.stakeholderAnalysis) {
        const stakeholderDesc = initiative.stakeholders
          .map(s => `${s.role} (${s.size} people)`)
          .join(', ')

        // Call individual agents to get detailed data
        const stakeholderResult = await callAIAgent(
          `Analyze stakeholders for a ${initiative.changeType} at a ${initiative.orgSize}-person organization. Groups: ${stakeholderDesc}`,
          AGENT_IDS.STAKEHOLDER_ANALYSIS
        )

        const commResult = await callAIAgent(
          `Create communication strategies for these stakeholder groups: ${stakeholderDesc} affected by ${initiative.changeType}`,
          AGENT_IDS.COMMUNICATION_STRATEGY
        )

        const roadmapResult = await callAIAgent(
          `Build a change roadmap for ${initiative.changeType}. Timeline: ${initiative.timeline}. Objectives: ${initiative.objectives}`,
          AGENT_IDS.ROADMAP_BUILDER
        )

        const alignmentResult = await callAIAgent(
          `Identify alignment risks for ${initiative.changeType}. Stakeholders: ${stakeholderDesc}. Timeline: ${initiative.timeline}`,
          AGENT_IDS.ALIGNMENT_CHECK
        )

        const reflectionResult = await callAIAgent(
          `Create post-launch reflection prompts for ${initiative.changeType}. Stakeholders: ${stakeholderDesc}. Success metrics and learning questions needed.`,
          AGENT_IDS.REFLECTION_GUIDE
        )

        // Update initiative with results
        initiative.results = {
          ...initiative.results,
          stakeholderAnalysis: stakeholderResult.success ? stakeholderResult.response.result : undefined,
          communicationStrategies: commResult.success ? commResult.response.result.communication_strategies : undefined,
          roadmapStages: roadmapResult.success ? roadmapResult.response.result.roadmap_stages : undefined,
          alignmentRisks: alignmentResult.success ? alignmentResult.response.result.misalignment_risks : undefined,
          reflectionData: reflectionResult.success ? {
            success_metrics: reflectionResult.response.result.success_metrics,
            reflection_prompts: reflectionResult.response.result.reflection_prompts
          } : undefined
        }

        // Save updated initiative
        const updatedInitiatives = initiatives.map(i => i.id === initiative.id ? initiative : i)
        saveInitiatives(updatedInitiatives)
        setCurrentInitiative(initiative)
      }

      setView('results')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load results')
    } finally {
      setLoading(false)
    }
  }

  // Dashboard View
  if (view === 'dashboard') {
    return (
      <div className="min-h-screen bg-[#FAF9F6]">
        <div className="max-w-7xl mx-auto px-8 py-12">
          {/* Header */}
          <div className="mb-12">
            <h1 className="text-4xl font-light text-gray-800 mb-3">Change Navigator</h1>
            <p className="text-lg text-gray-600">Guide your organization through transformational change with evidence-based strategies</p>
          </div>

          {/* Start New Initiative Button */}
          <div className="mb-8">
            <Button
              onClick={() => setView('new')}
              className="bg-[#8B9E87] hover:bg-[#7a8d76] text-white px-6 py-6 text-lg"
              size="lg"
            >
              <FiPlus className="mr-2 h-5 w-5" />
              Start New Initiative
            </Button>
          </div>

          {/* Initiatives Grid */}
          {initiatives.length === 0 ? (
            <Card className="border-[#A39E93] border-2">
              <CardContent className="py-16 text-center">
                <FiBookOpen className="mx-auto h-16 w-16 text-[#A39E93] mb-4" />
                <h3 className="text-xl font-medium text-gray-700 mb-2">No initiatives yet</h3>
                <p className="text-gray-600">Start your first change initiative to begin building your change plan</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {initiatives.map(initiative => (
                <Card
                  key={initiative.id}
                  className="border-[#A39E93] hover:border-[#8B9E87] transition-colors cursor-pointer"
                  onClick={() => loadInitiativeResults(initiative)}
                >
                  <CardHeader>
                    <CardTitle className="text-lg text-gray-800">{initiative.name}</CardTitle>
                    <CardDescription className="text-sm text-gray-600">
                      {initiative.changeType}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div>Timeline: {initiative.timeline}</div>
                      <div>Organization: {initiative.orgSize} people</div>
                      <div>Stakeholder groups: {initiative.stakeholders.length}</div>
                      <div className="text-xs text-gray-500 mt-4">
                        Last updated: {new Date(initiative.lastUpdated).toLocaleDateString()}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  // New Initiative Form View
  if (view === 'new') {
    return (
      <div className="min-h-screen bg-[#FAF9F6]">
        <div className="max-w-4xl mx-auto px-8 py-12">
          {/* Back Button */}
          <Button
            variant="ghost"
            onClick={() => setView('dashboard')}
            className="mb-6 text-gray-600 hover:text-gray-800"
          >
            ← Back to Dashboard
          </Button>

          <div className="mb-8">
            <h1 className="text-3xl font-light text-gray-800 mb-2">Define Your Change Initiative</h1>
            <p className="text-gray-600">Provide context about your change to generate a comprehensive plan</p>
          </div>

          <Card className="border-[#A39E93]">
            <CardContent className="pt-6 space-y-8">
              {/* Basic Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-800">Basic Information</h3>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Initiative Name *
                  </label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., CRM System Implementation"
                    className="border-[#A39E93]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Change Type *
                  </label>
                  <select
                    value={formData.changeType}
                    onChange={(e) => setFormData(prev => ({ ...prev, changeType: e.target.value }))}
                    className="w-full border border-[#A39E93] rounded-md px-3 py-2 text-gray-700"
                  >
                    <option>Digital Transformation</option>
                    <option>Restructuring</option>
                    <option>Process Shift</option>
                    <option>Cultural Change</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Organization Size *
                    </label>
                    <Input
                      value={formData.orgSize}
                      onChange={(e) => setFormData(prev => ({ ...prev, orgSize: e.target.value }))}
                      placeholder="e.g., 200"
                      type="number"
                      className="border-[#A39E93]"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Timeline *
                    </label>
                    <Input
                      value={formData.timeline}
                      onChange={(e) => setFormData(prev => ({ ...prev, timeline: e.target.value }))}
                      placeholder="e.g., 6 months"
                      className="border-[#A39E93]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Objectives *
                  </label>
                  <Textarea
                    value={formData.objectives}
                    onChange={(e) => setFormData(prev => ({ ...prev, objectives: e.target.value }))}
                    placeholder="Describe the key goals and expected outcomes of this change..."
                    className="border-[#A39E93] min-h-[100px]"
                  />
                </div>
              </div>

              {/* Stakeholder Groups */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-gray-800">Stakeholder Groups</h3>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setFormData(prev => ({
                      ...prev,
                      stakeholders: [...prev.stakeholders, { role: '', size: '', sentiment: 50 }]
                    }))}
                    className="border-[#8B9E87] text-[#8B9E87] hover:bg-[#8B9E87] hover:text-white"
                  >
                    <FiPlus className="mr-1 h-4 w-4" />
                    Add Group
                  </Button>
                </div>

                {formData.stakeholders.map((stakeholder, index) => (
                  <Card key={index} className="border-[#A39E93] bg-white">
                    <CardContent className="pt-4">
                      <div className="flex items-start gap-4">
                        <div className="flex-1 space-y-3">
                          <div className="grid grid-cols-2 gap-3">
                            <Input
                              value={stakeholder.role}
                              onChange={(e) => {
                                const newStakeholders = [...formData.stakeholders]
                                newStakeholders[index].role = e.target.value
                                setFormData(prev => ({ ...prev, stakeholders: newStakeholders }))
                              }}
                              placeholder="Role (e.g., Sales Reps)"
                              className="border-[#A39E93]"
                            />
                            <Input
                              value={stakeholder.size}
                              onChange={(e) => {
                                const newStakeholders = [...formData.stakeholders]
                                newStakeholders[index].size = e.target.value
                                setFormData(prev => ({ ...prev, stakeholders: newStakeholders }))
                              }}
                              placeholder="Size (e.g., 50)"
                              type="number"
                              className="border-[#A39E93]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-600 mb-1">
                              Initial Sentiment: {stakeholder.sentiment}/100
                            </label>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={stakeholder.sentiment}
                              onChange={(e) => {
                                const newStakeholders = [...formData.stakeholders]
                                newStakeholders[index].sentiment = parseInt(e.target.value)
                                setFormData(prev => ({ ...prev, stakeholders: newStakeholders }))
                              }}
                              className="w-full accent-[#8B9E87]"
                            />
                          </div>
                        </div>
                        {formData.stakeholders.length > 1 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const newStakeholders = formData.stakeholders.filter((_, i) => i !== index)
                              setFormData(prev => ({ ...prev, stakeholders: newStakeholders }))
                            }}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <FiTrash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Error Display */}
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-md p-4 flex items-start gap-3">
                  <FiAlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
                  <div className="text-sm text-red-800">{error}</div>
                </div>
              )}

              {/* Submit Button */}
              <div className="flex justify-end gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setView('dashboard')}
                  className="border-[#A39E93] text-gray-700"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateInitiative}
                  disabled={loading}
                  className="bg-[#8B9E87] hover:bg-[#7a8d76] text-white px-8"
                >
                  {loading ? (
                    <>
                      <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                      Generating Plan...
                    </>
                  ) : (
                    <>
                      <FiArrowRight className="mr-2 h-4 w-4" />
                      Generate Change Plan
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // Results View
  if (view === 'results' && currentInitiative) {
    return (
      <div className="min-h-screen bg-[#FAF9F6]">
        <div className="max-w-7xl mx-auto px-8 py-12">
          {/* Header */}
          <div className="mb-8">
            <Button
              variant="ghost"
              onClick={() => setView('dashboard')}
              className="mb-4 text-gray-600 hover:text-gray-800"
            >
              ← Back to Dashboard
            </Button>
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-3xl font-light text-gray-800 mb-2">{currentInitiative.name}</h1>
                <p className="text-gray-600">{currentInitiative.changeType} · {currentInitiative.timeline}</p>
              </div>
              <Button
                variant="outline"
                className="border-[#8B9E87] text-[#8B9E87] hover:bg-[#8B9E87] hover:text-white"
              >
                <FiDownload className="mr-2 h-4 w-4" />
                Export PDF
              </Button>
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <Card className="border-[#A39E93]">
              <CardContent className="py-16 text-center">
                <FiLoader className="mx-auto h-12 w-12 text-[#8B9E87] animate-spin mb-4" />
                <p className="text-gray-600">Analyzing stakeholder dynamics and building your change plan...</p>
              </CardContent>
            </Card>
          )}

          {/* Error State */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4 flex items-start gap-3 mb-6">
              <FiAlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
              <div className="text-sm text-red-800">{error}</div>
            </div>
          )}

          {/* Tab Navigation */}
          {!loading && (
            <>
              <div className="flex gap-2 mb-6 border-b border-[#A39E93]">
                <button
                  onClick={() => setActiveTab('stakeholders')}
                  className={`px-6 py-3 font-medium transition-colors flex items-center gap-2 ${
                    activeTab === 'stakeholders'
                      ? 'text-[#8B9E87] border-b-2 border-[#8B9E87]'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  <FiUsers className="h-4 w-4" />
                  Stakeholders
                </button>
                <button
                  onClick={() => setActiveTab('communications')}
                  className={`px-6 py-3 font-medium transition-colors flex items-center gap-2 ${
                    activeTab === 'communications'
                      ? 'text-[#8B9E87] border-b-2 border-[#8B9E87]'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  <FiMessageSquare className="h-4 w-4" />
                  Communications
                </button>
                <button
                  onClick={() => setActiveTab('roadmap')}
                  className={`px-6 py-3 font-medium transition-colors flex items-center gap-2 ${
                    activeTab === 'roadmap'
                      ? 'text-[#8B9E87] border-b-2 border-[#8B9E87]'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  <FiMap className="h-4 w-4" />
                  Roadmap
                </button>
                <button
                  onClick={() => setActiveTab('alignment')}
                  className={`px-6 py-3 font-medium transition-colors flex items-center gap-2 ${
                    activeTab === 'alignment'
                      ? 'text-[#8B9E87] border-b-2 border-[#8B9E87]'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  <FiCheckCircle className="h-4 w-4" />
                  Alignment
                </button>
                <button
                  onClick={() => setActiveTab('reflection')}
                  className={`px-6 py-3 font-medium transition-colors flex items-center gap-2 ${
                    activeTab === 'reflection'
                      ? 'text-[#8B9E87] border-b-2 border-[#8B9E87]'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  <FiBookOpen className="h-4 w-4" />
                  Reflection
                </button>
              </div>

              {/* Stakeholders Tab */}
              {activeTab === 'stakeholders' && (
                <div className="space-y-6">
                  {currentInitiative.results?.stakeholderAnalysis ? (
                    <>
                      {/* Overall Assessment */}
                      <Card className="border-[#8B9E87] bg-[#8B9E87]/5">
                        <CardContent className="pt-6">
                          <h3 className="font-medium text-gray-800 mb-2">Overall Resistance Assessment</h3>
                          <p className="text-gray-700">
                            {currentInitiative.results.stakeholderAnalysis.overall_resistance_assessment}
                          </p>
                          {currentInitiative.results.stakeholderAnalysis.critical_influencers?.length > 0 && (
                            <div className="mt-4">
                              <h4 className="text-sm font-medium text-gray-700 mb-2">Critical Influencers:</h4>
                              <div className="flex gap-2 flex-wrap">
                                {currentInitiative.results.stakeholderAnalysis.critical_influencers.map((influencer, i) => (
                                  <span key={i} className="bg-[#8B9E87] text-white px-3 py-1 rounded-full text-sm">
                                    {influencer}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      {/* Stakeholder Groups */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {currentInitiative.results.stakeholderAnalysis.stakeholder_groups?.map((group, index) => (
                          <StakeholderCard key={index} group={group} />
                        ))}
                      </div>
                    </>
                  ) : (
                    <Card className="border-[#A39E93]">
                      <CardContent className="py-12 text-center">
                        <FiUsers className="mx-auto h-12 w-12 text-[#A39E93] mb-4" />
                        <p className="text-gray-600">Loading stakeholder analysis...</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Communications Tab */}
              {activeTab === 'communications' && (
                <div className="space-y-6">
                  {currentInitiative.results?.communicationStrategies ? (
                    currentInitiative.results.communicationStrategies.map((strategy, index) => (
                      <CommunicationCard key={index} strategy={strategy} />
                    ))
                  ) : (
                    <Card className="border-[#A39E93]">
                      <CardContent className="py-12 text-center">
                        <FiMessageSquare className="mx-auto h-12 w-12 text-[#A39E93] mb-4" />
                        <p className="text-gray-600">Loading communication strategies...</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Roadmap Tab */}
              {activeTab === 'roadmap' && (
                <div className="space-y-6">
                  {currentInitiative.results?.roadmapStages ? (
                    <div className="space-y-4">
                      {currentInitiative.results.roadmapStages.map((stage, index) => (
                        <RoadmapStageCard key={index} stage={stage} />
                      ))}
                    </div>
                  ) : (
                    <Card className="border-[#A39E93]">
                      <CardContent className="py-12 text-center">
                        <FiMap className="mx-auto h-12 w-12 text-[#A39E93] mb-4" />
                        <p className="text-gray-600">Loading roadmap...</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Alignment Tab */}
              {activeTab === 'alignment' && (
                <div className="space-y-6">
                  {currentInitiative.results?.alignmentRisks ? (
                    <>
                      {/* Risks */}
                      <div>
                        <h3 className="text-lg font-medium text-gray-800 mb-4">Alignment Risks</h3>
                        <div className="space-y-4">
                          {currentInitiative.results.alignmentRisks.map((risk, index) => (
                            <AlignmentRiskCard key={index} risk={risk} />
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <Card className="border-[#A39E93]">
                      <CardContent className="py-12 text-center">
                        <FiCheckCircle className="mx-auto h-12 w-12 text-[#A39E93] mb-4" />
                        <p className="text-gray-600">Loading alignment check...</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Reflection Tab */}
              {activeTab === 'reflection' && (
                <div className="space-y-6">
                  {currentInitiative.results?.reflectionData ? (
                    <>
                      {/* Success Metrics */}
                      <div>
                        <h3 className="text-lg font-medium text-gray-800 mb-4">Success Metrics</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {currentInitiative.results.reflectionData.success_metrics?.map((metric, index) => (
                            <SuccessMetricCard key={index} metric={metric} />
                          ))}
                        </div>
                      </div>

                      {/* Reflection Prompts */}
                      <div>
                        <h3 className="text-lg font-medium text-gray-800 mb-4">Reflection Prompts</h3>
                        <div className="space-y-4">
                          {currentInitiative.results.reflectionData.reflection_prompts?.map((prompt, index) => (
                            <ReflectionPromptCard key={index} prompt={prompt} />
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <Card className="border-[#A39E93]">
                      <CardContent className="py-12 text-center">
                        <FiBookOpen className="mx-auto h-12 w-12 text-[#A39E93] mb-4" />
                        <p className="text-gray-600">Loading reflection guide...</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    )
  }

  return null
}

// Component: Stakeholder Card
function StakeholderCard({ group }: { group: StakeholderGroup }) {
  const [expanded, setExpanded] = useState(false)

  const getResistanceColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200'
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'low': return 'bg-green-100 text-green-800 border-green-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  return (
    <Card className="border-[#A39E93]">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg text-gray-800">{group.group_name}</CardTitle>
            <CardDescription className="text-sm mt-1">
              {group.size} · {group.bridges_stage?.replace('_', ' ')}
            </CardDescription>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getResistanceColor(group.resistance_level)}`}>
            {group.resistance_level} resistance
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-gray-600">Impact:</span>
              <span className="ml-2 font-medium text-gray-800">{group.impact_level}</span>
            </div>
            <div>
              <span className="text-gray-600">Emotional State:</span>
              <span className="ml-2 font-medium text-gray-800">{group.emotional_dynamics}</span>
            </div>
          </div>

          {group.key_concerns && group.key_concerns.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Key Concerns:</h4>
              <ul className="space-y-1">
                {group.key_concerns.map((concern, i) => (
                  <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                    <span className="text-[#8B9E87] mt-1">•</span>
                    {concern}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button
            onClick={() => setExpanded(!expanded)}
            className="text-sm text-[#8B9E87] hover:text-[#7a8d76] flex items-center gap-1"
          >
            {expanded ? <FiChevronUp className="h-4 w-4" /> : <FiChevronDown className="h-4 w-4" />}
            {expanded ? 'Hide' : 'Show'} ADKAR Readiness
          </button>

          {expanded && group.adkar_readiness && (
            <div className="bg-gray-50 rounded-md p-4 space-y-2">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-600">Awareness:</span>
                  <span className="ml-2 font-medium">{group.adkar_readiness.awareness}</span>
                </div>
                <div>
                  <span className="text-gray-600">Desire:</span>
                  <span className="ml-2 font-medium">{group.adkar_readiness.desire}</span>
                </div>
                <div>
                  <span className="text-gray-600">Knowledge:</span>
                  <span className="ml-2 font-medium">{group.adkar_readiness.knowledge}</span>
                </div>
                <div>
                  <span className="text-gray-600">Ability:</span>
                  <span className="ml-2 font-medium">{group.adkar_readiness.ability}</span>
                </div>
                <div>
                  <span className="text-gray-600">Reinforcement:</span>
                  <span className="ml-2 font-medium">{group.adkar_readiness.reinforcement}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// Component: Communication Card
function CommunicationCard({ strategy }: { strategy: CommunicationStrategy }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <Card className="border-[#A39E93]">
      <CardHeader>
        <CardTitle className="text-lg text-gray-800 capitalize">{strategy.stakeholder_group}</CardTitle>
        <CardDescription className="text-sm">
          Tone: {strategy.tone} · Frequency: {strategy.frequency}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">Key Messages:</h4>
            <ul className="space-y-1">
              {strategy.key_messages?.map((message, i) => (
                <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                  <span className="text-[#8B9E87] mt-1">•</span>
                  {message}
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <h4 className="font-medium text-gray-700 mb-1">Channels:</h4>
              <div className="flex flex-wrap gap-1">
                {strategy.recommended_channels?.map((channel, i) => (
                  <span key={i} className="bg-[#8B9E87]/10 text-[#8B9E87] px-2 py-1 rounded text-xs">
                    {channel}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-medium text-gray-700 mb-1">Messengers:</h4>
              <div className="flex flex-wrap gap-1">
                {strategy.messengers?.map((messenger, i) => (
                  <span key={i} className="bg-[#A39E93]/10 text-[#A39E93] px-2 py-1 rounded text-xs">
                    {messenger}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={() => setExpanded(!expanded)}
            className="text-sm text-[#8B9E87] hover:text-[#7a8d76] flex items-center gap-1"
          >
            {expanded ? <FiChevronUp className="h-4 w-4" /> : <FiChevronDown className="h-4 w-4" />}
            {expanded ? 'Hide' : 'Show'} Example Message
          </button>

          {expanded && strategy.example_message && (
            <div className="bg-[#8B9E87]/5 border border-[#8B9E87]/20 rounded-md p-4">
              <p className="text-sm text-gray-700 italic">{strategy.example_message}</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// Component: Roadmap Stage Card
function RoadmapStageCard({ stage }: { stage: RoadmapStage }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <Card className={`border-2 ${stage.critical_path ? 'border-[#8B9E87] bg-[#8B9E87]/5' : 'border-[#A39E93]'}`}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg text-gray-800">
              Stage {stage.stage_number}: {stage.stage_name}
            </CardTitle>
            <CardDescription className="text-sm mt-1">
              {stage.kotter_step} · {stage.duration}
            </CardDescription>
          </div>
          {stage.critical_path && (
            <span className="bg-[#8B9E87] text-white px-3 py-1 rounded-full text-xs font-medium">
              Critical Path
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">Key Activities:</h4>
            <ul className="space-y-1">
              {stage.key_activities?.map((activity, i) => (
                <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                  <span className="text-[#8B9E87] mt-1">•</span>
                  {activity}
                </li>
              ))}
            </ul>
          </div>

          {stage.milestones && stage.milestones.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Milestones:</h4>
              <div className="space-y-1">
                {stage.milestones.map((milestone, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-gray-600">
                    <FiCheckCircle className="h-4 w-4 text-[#8B9E87] mt-0.5" />
                    {milestone}
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={() => setExpanded(!expanded)}
            className="text-sm text-[#8B9E87] hover:text-[#7a8d76] flex items-center gap-1"
          >
            {expanded ? <FiChevronUp className="h-4 w-4" /> : <FiChevronDown className="h-4 w-4" />}
            {expanded ? 'Hide' : 'Show'} Success Criteria
          </button>

          {expanded && (
            <div className="space-y-3">
              {stage.success_criteria && stage.success_criteria.length > 0 && (
                <div className="bg-green-50 rounded-md p-3">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Success Criteria:</h4>
                  <ul className="space-y-1">
                    {stage.success_criteria.map((criteria, i) => (
                      <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                        <span className="text-green-600 mt-1">✓</span>
                        {criteria}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {stage.dependencies && stage.dependencies.length > 0 && (
                <div className="bg-blue-50 rounded-md p-3">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Dependencies:</h4>
                  <ul className="space-y-1">
                    {stage.dependencies.map((dep, i) => (
                      <li key={i} className="text-sm text-gray-600">{dep}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// Component: Alignment Risk Card
function AlignmentRiskCard({ risk }: { risk: MisalignmentRisk }) {
  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200'
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'low': return 'bg-green-100 text-green-800 border-green-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  return (
    <Card className="border-[#A39E93]">
      <CardHeader>
        <div className="flex items-start justify-between">
          <CardTitle className="text-lg text-gray-800">{risk.risk_area}</CardTitle>
          <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getSeverityColor(risk.severity)}`}>
            {risk.severity} severity
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-1">Description:</h4>
            <p className="text-sm text-gray-600">{risk.description}</p>
          </div>
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-1">Potential Impact:</h4>
            <p className="text-sm text-gray-600">{risk.potential_impact}</p>
          </div>
          <div className="bg-[#8B9E87]/5 border border-[#8B9E87]/20 rounded-md p-3">
            <h4 className="text-sm font-medium text-gray-700 mb-1">Mitigation Approach:</h4>
            <p className="text-sm text-gray-700">{risk.mitigation_approach}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Component: Success Metric Card
function SuccessMetricCard({ metric }: { metric: SuccessMetric }) {
  return (
    <Card className="border-[#A39E93]">
      <CardHeader>
        <CardTitle className="text-base text-gray-800">{metric.metric_name}</CardTitle>
        <CardDescription className="text-xs">
          {metric.metric_type} · {metric.measurement_frequency}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 text-sm">
          <div>
            <span className="text-gray-600">Target:</span>
            <p className="text-gray-800 mt-1">{metric.target}</p>
          </div>
          <div>
            <span className="text-gray-600">Measurement:</span>
            <p className="text-gray-800 mt-1">{metric.measurement_method}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Component: Reflection Prompt Card
function ReflectionPromptCard({ prompt }: { prompt: ReflectionPrompt }) {
  return (
    <Card className="border-[#A39E93]">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-base text-gray-800 capitalize">{prompt.audience}</CardTitle>
            <CardDescription className="text-sm mt-1">
              {prompt.timing} · {prompt.reflection_focus}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">Reflection Questions:</h4>
          <ul className="space-y-2">
            {prompt.questions?.map((question, i) => (
              <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                <span className="text-[#8B9E87] mt-1">?</span>
                {question}
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}
