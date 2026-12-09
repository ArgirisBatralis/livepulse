import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import AttendeeSparkline from './AttendeeSparkline.vue';

const series = [
  { t: 0, v: 180 },
  { t: 1, v: 186 },
  { t: 2, v: 184 },
];

describe('AttendeeSparkline', () => {
  it('draws a line and an end dot', () => {
    const wrapper = mount(AttendeeSparkline, { props: { series } });

    const points = wrapper.find('polyline').attributes('points')!.split(' ');

    expect(points).toHaveLength(3);
    expect(wrapper.find('circle').exists()).toBe(true);
  });

  it('describes the trend for screen readers', () => {
    const wrapper = mount(AttendeeSparkline, { props: { series } });

    expect(wrapper.attributes('role')).toBe('img');
    expect(wrapper.attributes('aria-label')).toBe('Attendees from 180 to 184');
  });

  it('draws a flat line for a single value', () => {
    const wrapper = mount(AttendeeSparkline, {
      props: { series: [{ t: 0, v: 96 }] },
    });

    const ys = wrapper
      .find('polyline')
      .attributes('points')!
      .split(' ')
      .map((pair) => pair.split(',')[1]);

    expect(new Set(ys).size).toBe(1);
    expect(wrapper.attributes('aria-label')).toBe('Attendees steady at 96');
  });

  it('draws nothing without data', () => {
    const wrapper = mount(AttendeeSparkline, { props: { series: [] } });

    expect(wrapper.find('polyline').exists()).toBe(false);
    expect(wrapper.attributes('aria-label')).toBe('No attendee trend yet');
  });

  it('can be muted', () => {
    const wrapper = mount(AttendeeSparkline, {
      props: { series, muted: true },
    });

    expect(wrapper.classes()).toContain('sparkline--muted');
  });
});
