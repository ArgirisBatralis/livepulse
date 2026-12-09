import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import AttendeesChart from './AttendeesChart.vue';

const BASE = Date.parse('2026-12-09T12:00:00Z');

const series = [
  { t: BASE, v: 184 },
  { t: BASE + 2000, v: 188 },
  { t: BASE + 4000, v: 191 },
  { t: BASE + 6000, v: 197 },
];

function mountChart(data = series) {
  return mount(AttendeesChart, { props: { series: data } });
}

describe('AttendeesChart', () => {
  it('draws the line, area and round y-axis ticks', () => {
    const wrapper = mountChart();

    expect(wrapper.find('.chart__line').attributes('d')).toMatch(/^M/);
    expect(wrapper.find('.chart__area').attributes('d')).toMatch(/Z$/);
    expect(
      wrapper.findAll('.chart__y-tick').map((tick) => tick.text()),
    ).toEqual(['180', '185', '190', '195', '200']);
  });

  it('labels the latest value at the end of the line', () => {
    const wrapper = mountChart();

    expect(wrapper.find('.chart__end-label').text()).toBe('197');
  });

  it('has an accessible summary and a data table', () => {
    const wrapper = mountChart();

    expect(wrapper.find('.chart__plot').attributes('aria-label')).toContain(
      'from 184 to 197',
    );

    const rows = wrapper.findAll('.chart__table tbody tr');

    expect(rows).toHaveLength(4);
    expect(rows[0]!.text()).toContain('197');
  });

  it('shows a tooltip for the point picked with the keyboard', async () => {
    const wrapper = mountChart();
    const plot = wrapper.find('.chart__plot');

    expect(wrapper.find('.chart__tooltip').exists()).toBe(false);

    await plot.trigger('keydown', { key: 'End' });
    expect(wrapper.find('.chart__tooltip').text()).toContain('197');

    await plot.trigger('keydown', { key: 'ArrowLeft' });
    expect(wrapper.find('.chart__tooltip').text()).toContain('191');

    await plot.trigger('keydown', { key: 'Home' });
    expect(wrapper.find('.chart__tooltip').text()).toContain('184');

    await plot.trigger('keydown', { key: 'Escape' });
    expect(wrapper.find('.chart__tooltip').exists()).toBe(false);
  });

  it('renders a single point without breaking', () => {
    const wrapper = mountChart([{ t: BASE, v: 96 }]);

    expect(wrapper.find('.chart__line').attributes('d')).not.toContain('NaN');
    expect(wrapper.find('.chart__end-label').text()).toBe('96');
  });
});
