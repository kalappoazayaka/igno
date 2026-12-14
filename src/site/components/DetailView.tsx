import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { TIER_LABELS } from '@/workstation/data/trackGuide'
import { SITE_FAMILIES, getFamilyDetails } from '../data/families'
import { getFallbackDataUrl } from '../webgl/fallbackTextures'
import type { StagePhase } from '../webgl/StageEngine'

interface DetailViewProps {
  familyIndex: number
  phase: StagePhase
  onBack: () => void
  onSwitchFamily: (nextIndex: number) => void
}

export default function DetailView({
  familyIndex,
  phase,
  onBack,
  onSwitchFamily,
}: DetailViewProps) {
  const scrollRef = useRef<HTMLElement>(null)
  const targetFamily = SITE_FAMILIES[familyIndex] ?? SITE_FAMILIES[0]
  const details = getFamilyDetails(targetFamily.id)
  const { family, subRoles, durationRange, tierRange } = details

  const [imgSrc, setImgSrc] = useState(family.imageUrl)

  useEffect(() => {
    setImgSrc(family.imageUrl)
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0
    }
  }, [family.id, family.imageUrl])

  const stateAttr =
    phase === 'detail' ? 'open' : phase === 'exiting' ? 'exiting' : 'entering'

  return (
    <section
      ref={scrollRef}
      className="detail-overlay"
      data-state={stateAttr}
      data-family={family.id}
      aria-label={`${family.shortTitle} (${family.koreanTitle}) 세부 직무 안내`}
    >
      <div className="detail-container">
        {/* Inline back link (zero fixed top bar) */}
        <div className="detail-topbar-inline">
          <button type="button" className="detail-back-inline" onClick={onBack}>
            <ArrowLeft size={16} strokeWidth={1.8} aria-hidden="true" />
            <span>이전 화면으로</span>
          </button>
          <span className="detail-crumb tabular-nums">
            {family.indexLabel} / 04 · {family.shortTitle}
          </span>
        </div>

        {/* Editorial Hero */}
        <header className="detail-hero">
          <div className="detail-hero-copy">
            <p className="detail-kicker">
              <span className="detail-family-dot" aria-hidden="true" />
              <span>{family.fullEnglish}</span>
            </p>
            <h1 className="detail-title">{family.shortTitle}</h1>
            <p className="detail-ko-sub">{family.koreanTitle}</p>
            <p className="detail-lead">{family.editorialLead}</p>

            <dl className="detail-meta">
              <div>
                <dt>세부 직무</dt>
                <dd className="tabular-nums">{subRoles.length}개</dd>
              </div>
              <div>
                <dt>예상 소요</dt>
                <dd className="tabular-nums">{durationRange}</dd>
              </div>
              <div>
                <dt>난이도 범위</dt>
                <dd>{tierRange}</dd>
              </div>
            </dl>
          </div>

          <figure className="detail-hero-figure">
            <div className="detail-hero-frame">
              <img
                src={imgSrc}
                alt={family.imageAlt}
                crossOrigin={imgSrc.startsWith('http') ? 'anonymous' : undefined}
                decoding="async"
                onError={() => setImgSrc(getFallbackDataUrl(family.id))}
              />
            </div>
            <figcaption className="detail-hero-caption">
              <span>{family.summary}</span>
              <span className="detail-hero-credit">{family.imageCredit}</span>
            </figcaption>
          </figure>
        </header>

        {/* Sub-roles (no photos on sub-role cards per IGNO guidelines) */}
        <section className="detail-roles-section" aria-labelledby="detail-roles-heading">
          <div className="detail-section-head">
            <h2 id="detail-roles-heading" className="detail-section-title">
              세부 직무 고르기
            </h2>
            <p className="detail-section-sub">
              입문부터 심화까지 실제 기업의 요청서와 데이터로 하루를 일해요.
            </p>
          </div>

          <ol className="detail-roles-grid">
            {subRoles.map(({ track, guide, durationText }, idx) => (
              <li key={track.id} className="detail-role-card" data-family={family.id}>
                <div className="detail-role-top">
                  <span className="detail-role-num tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="detail-role-badges">
                    <span className="detail-role-tier">{TIER_LABELS[guide.tier]}</span>
                    <span className="detail-role-time tabular-nums">{durationText}</span>
                  </div>
                </div>

                <h3 className="detail-role-title">{track.title}</h3>
                <p className="detail-role-company">
                  {track.company} · {track.englishTitle}
                </p>

                <p className="detail-role-about">{guide.about}</p>
                <p className="detail-role-example">{guide.example}</p>

                <ol className="detail-role-schedule" aria-label="하루 일정">
                  {guide.tasks.map((task) => (
                    <li key={task.id}>
                      <span className={`detail-task-slot${task.isTwist ? ' is-twist' : ''}`}>
                        {task.isTwist ? '돌발' : task.timeSlot}
                      </span>
                      <span className="detail-task-label">{task.label}</span>
                    </li>
                  ))}
                </ol>

                <a href={`#workstation?track=${track.id}`} className="detail-role-cta">
                  <span>이 직무로 출근하기</span>
                  <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ol>
        </section>

        {/* Workday process summary */}
        <section className="detail-flow-section" aria-label="하루 근무 흐름">
          <div className="detail-flow-grid">
            <article className="detail-flow-item">
              <span className="detail-flow-idx tabular-nums">01</span>
              <h3>입사시험으로 시작 레벨 맞추기</h3>
              <p>
                짧은 직무 퀴즈로 현재 실무 감각을 확인하고 나에게 맞는 지원 수준으로 오전 9시
                출근을 시작해요.
              </p>
            </article>
            <article className="detail-flow-item">
              <span className="detail-flow-idx tabular-nums">02</span>
              <h3>역질문 · 실무 과제 · 돌발 지시</h3>
              <p>
                빠진 조건을 AI 팀장에게 먼저 되묻고, 중간에 바뀌는 돌발 변수까지 반영해
                과제 4건을 완수해요.
              </p>
            </article>
            <article className="detail-flow-item">
              <span className="detail-flow-idx tabular-nums">03</span>
              <h3>일한 순서가 남는 IGNIUM 인증서</h3>
              <p>
                완성본뿐 아니라 확인 순서와 수정 기록이 모두 담긴 인증서를 받아 누구나 코드로
                검증할 수 있어요.
              </p>
            </article>
          </div>
        </section>

        {/* Other job families quick switch + footer */}
        <footer className="detail-footer">
          <div className="detail-siblings">
            <span className="detail-siblings-label">다른 직군 둘러보기</span>
            <div className="detail-sibling-list">
              {SITE_FAMILIES.map((other, idx) => {
                if (idx === familyIndex) return null
                return (
                  <button
                    key={other.id}
                    type="button"
                    data-family={other.id}
                    className="detail-sibling-btn"
                    onClick={() => onSwitchFamily(idx)}
                  >
                    <span className="detail-sibling-dot" aria-hidden="true" />
                    <span className="detail-sibling-en">{other.shortTitle}</span>
                    <span className="detail-sibling-ko">{other.koreanTitle}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="detail-footer-bottom">
            <button type="button" className="detail-footer-back" onClick={onBack}>
              <ArrowLeft size={15} strokeWidth={1.8} aria-hidden="true" />
              <span>메인 3D 쇼케이스로 돌아가기</span>
            </button>
            <p className="detail-copyright">
              © 2026 IGNO · Team IGNITE ·{' '}
              <a href="mailto:igno.qualify@gmail.com">igno.qualify@gmail.com</a>
            </p>
          </div>
        </footer>
      </div>
    </section>
  )
}
