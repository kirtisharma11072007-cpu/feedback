import React from 'react'
import { CProgress, CProgressBar } from '@coreui/react'

const ProgressBar = ({ currentStep }) => {
    const steps = [
        { title: 'Personal Info', step: 1 },
        { title: 'Subject Selection', step: 2 },
        { title: 'Feedback', step: 3 },
    ]

    const progressPercentage = (currentStep / steps.length) * 100

    return (
        <div className="mb-4">
            <div className="d-flex justify-content-between mb-1">
                {steps.map((step, index) => (
                    <div
                        key={index}
                        className={`text-center ${currentStep >= step.step ? 'text-primary' : 'text-muted'}`}
                    >
                        <div
                            className={`rounded-circle d-flex align-items-center justify-content-center mx-auto mb-1
              ${currentStep >= step.step ? 'bg-primary text-white' : 'bg-light'}`}
                            style={{ width: '2rem', height: '2rem' }}
                        >
                            {step.step}
                        </div>
                        <small>{step.title}</small>
                    </div>
                ))}
            </div>
            <CProgress className="mb-3">
                <CProgressBar value={progressPercentage} />
            </CProgress>
        </div>
    )
}

export default ProgressBar
