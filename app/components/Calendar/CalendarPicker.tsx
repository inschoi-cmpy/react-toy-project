        <div className={styles.monthGrid} role="group" aria-label="월">
          {
            monthList.map((item) => (
              <button
                key={`${item}월`}
                className={styles.monthOption}
                type="button"
                aria-pressed={item === selectedMonth}
                onClick={() => handleApply(item)}>
              {item}월
              </button>
            ))
          }
        </div>
      </dialog>
  );
}
