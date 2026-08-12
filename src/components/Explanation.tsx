import { Icon } from './Icon'

export function Explanation() {
  return (
    <section className="explanation" aria-labelledby="explanation-title">
      <h2 id="explanation-title">为什么推荐这个线径</h2>
      <div className="explanation-grid">
        <article>
          <Icon name="scale" />
          <div>
            <h3>允许损耗上限决定最小线径</h3>
            <p>3% 比 10% 更严格；上限放宽只会让较细规格达标，并不代表性能更好。</p>
          </div>
        </article>
        <article>
          <Icon name="wave" />
          <div>
            <h3>功率决定估算电流与线缆耗散</h3>
            <p>损耗比例不随功率改变，但功率越高，电流与线缆发热风险越高。</p>
          </div>
        </article>
        <article>
          <Icon name="clipboard" />
          <div>
            <h3>损耗合格不等于载流安全</h3>
            <p>实际 DCR、额定电流、端子能力、敷设条件和设备手册必须最终核对。</p>
          </div>
        </article>
      </div>
    </section>
  )
}
