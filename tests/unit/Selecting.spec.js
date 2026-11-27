import { nextTick } from "vue"
import { mount, shallowMount } from '@vue/test-utils'
import VueSelect from '../../src/components/Select.vue'
import { mountDefault } from '../helpers'

describe('VS - Selecting Values', () => {
  let defaultProps

  beforeEach(() => {
    defaultProps = {
      modelValue: 'one',
      options: ['one', 'two', 'three'],
    }
  })

  it('can accept an array with pre-selected values', () => {
    const Select = shallowMount(VueSelect, {
      props: defaultProps,
    })
    expect(Select.vm.selectedValue).toEqual([Select.vm.modelValue])
  })

  it('can accept an array of objects and pre-selected value (single)', () => {
    const Select = shallowMount(VueSelect, {
      props: {
        modelValue: { label: 'This is Foo', value: 'foo' },
        options: [
          { label: 'This is Foo', value: 'foo' },
          { label: 'This is Bar', value: 'bar' },
        ],
      },
    })
    expect(Select.vm.selectedValue).toEqual([Select.vm.modelValue])
  })

  it('can accept an array of objects and pre-selected values (multiple)', () => {
    const Select = shallowMount(VueSelect, {
      props: {
        modelValue: [
          { label: 'This is Foo', value: 'foo' },
          { label: 'This is Bar', value: 'bar' },
        ],
        options: [
          { label: 'This is Foo', value: 'foo' },
          { label: 'This is Bar', value: 'bar' },
        ],
      },
      multiple: true,
    })

    expect(Select.vm.selectedValue).toEqual(Select.vm.modelValue)
  })

  it('ignores a pending option click when disabled before mouseup', async () => {
    const select = mount(VueSelect, {
      propsData: { value: 'Apple', options: ['Apple', 'Orange'] },
    })
    const search = select.findComponent({ ref: 'search' })
    await search.trigger('focus')
    const orange = select.findAll('[role="option"]').at(1)
    await orange.trigger('mousedown')
    await select.setProps({ disabled: true })
    await search.trigger('blur')
    await orange.trigger('mouseup')
    await orange.trigger('click')

    expect(select.emitted('input')).toBeUndefined()
    expect(select.emitted('option:selecting')).toBeUndefined()

    await select.setProps({ disabled: false })
    await orange.trigger('click')
    expect(select.emitted('input')).toEqual([['Orange']])
    select.destroy()
  })

  it('can select an option on tab', () => {
    const Select = shallowMount(VueSelect, {
      props: {
        selectOnTab: true,
      },
    })

    const spy = jest.spyOn(Select.vm, 'typeAheadSelect')

    Select.find('.vs__search').trigger('keydown.tab')

    expect(spy).toHaveBeenCalledWith()
  })

  it('can deselect a pre-selected object', () => {
    const Select = shallowMount(VueSelect, {
      props: {
        multiple: true,
        options: [
          { label: 'This is Foo', value: 'foo' },
          { label: 'This is Bar', value: 'bar' },
        ],
      },
    })

    Select.vm.$data._value = [
      { label: 'This is Foo', value: 'foo' },
      { label: 'This is Bar', value: 'bar' },
    ]

    Select.vm.deselect({ label: 'This is Foo', value: 'foo' })
    expect(Select.vm.selectedValue).toEqual([
      { label: 'This is Bar', value: 'bar' },
    ])
  })

  it('can deselect a pre-selected string', () => {
    const Select = shallowMount(VueSelect, {
      props: {
        multiple: true,
        options: ['foo', 'bar'],
      },
    })

    Select.vm.$data._value = 'foo'

    Select.vm.deselect('foo')
    expect(Select.vm.selectedValue).toEqual([])
  })

  it('can deselect an option when multiple is false', () => {
    const Select = shallowMount(VueSelect)

    Select.vm.$data._value = 'foo'

    Select.vm.deselect('foo')
    expect(Select.vm.selectedValue).toEqual([])
  })

  it('can determine if the value prop is empty', () => {
    const Select = shallowMount(VueSelect, {
      props: {
        options: ['one', 'two', 'three'],
      },
    })

    const select = Select.vm
    expect(select.isValueEmpty).toEqual(true)

    select.select(['one'])
    expect(select.isValueEmpty).toEqual(false)

    select.select('one')
    expect(select.isValueEmpty).toEqual(false)

    select.select({ label: 'foo', modelValue: 'foo' })
    expect(select.isValueEmpty).toEqual(false)

    select.select('')
    expect(select.isValueEmpty).toEqual(true)

    select.select(null)
    expect(select.isValueEmpty).toEqual(true)
  })

  it('should reset the selected values when the multiple property changes', () => {
    const Select = shallowMount(VueSelect, {
      props: {
        multiple: true,
        options: ['one', 'two', 'three'],
      },
    })

    Select.setProps({ multiple: false })
    expect(Select.vm.selectedValue).toEqual([])

    Select.setProps({ multiple: true })
    expect(Select.vm.selectedValue).toEqual([])
  })

  it('can retain values present in a new array of options', () => {
    const Select = shallowMount(VueSelect, {
      props: {
        modelValue: ['one'],
        options: ['one', 'two', 'three'],
      },
    })

    Select.setProps({ options: ['one', 'five', 'six'] })
    expect(Select.vm.selectedValue).toEqual(['one'])
  })

  it('can determine if an object is already selected', () => {
    const Select = shallowMount(VueSelect, {
      props: {
        modelValue: [{ label: 'one' }],
        options: [{ label: 'one' }],
      },
    })

    expect(Select.vm.isOptionSelected({ label: 'one' })).toEqual(true)
  })

  it('can use v-model syntax for a two way binding to a parent component', async () => {
    const Parent = mount({
      data: () => ({ modelValue: 'foo', options: ['foo', 'bar', 'baz'] }),
      template: `<div><v-select :options="options" v-model="modelValue" /></div>`,
      components: { 'v-select': VueSelect },
    })
    const Select = Parent.findComponent(VueSelect).vm

    expect(Select.modelValue).toEqual('foo')
    expect(Select.selectedValue).toEqual(['foo'])

    Select.select('bar')
    await nextTick()
    expect(Parent.vm.modelValue).toEqual('bar')
  })

  it('can check if a string value is selected when the value is an object and multiple is true', () => {
    const Select = shallowMount(VueSelect, {
      props: {
        multiple: true,
        modelValue: [{ label: 'foo', value: 'bar' }],
      },
    })
    expect(Select.vm.isOptionSelected({ label: 'foo', value: 'bar' })).toEqual(
      true
    )
  })

  it('can select two options with the same label', () => {
    const options = [
      { label: 'one', id: 1 },
      { label: 'one', id: 2 },
    ]
    const Select = mountDefault({ options, multiple: true })

    Select.vm.select({ label: 'one', id: 1 })
    Select.vm.select({ label: 'one', id: 2 })

    expect(Select.vm.selectedValue).toEqual(options)
  })

  it('can select a false boolean option', async () => {
    const Select = mountDefault({
      options: [false],
    })

    expect(Select.vm.isOptionSelected(false)).toBeFalsy()
    expect(Select.vm.optionExists(false)).toBeTruthy()

    Select.vm.open = true
    await nextTick()

    Select.find('.vs__dropdown-option').trigger('click')
    await nextTick()

    expect(Select.vm.selectedValue).toEqual([false])
  })

  describe('input Event', () => {
    it('will trigger the input event when the selection changes', () => {
      const Select = shallowMount(VueSelect)
      Select.vm.select('bar')
      expect(Select.emitted('update:modelValue')[0]).toEqual(['bar'])
    })

    it('will trigger the input event when the selection changes and multiple is true', () => {
      const Select = shallowMount(VueSelect, {
        props: { multiple: true, modelValue: ['foo'], options: ['foo', 'bar'] },
      })
      Select.vm.select('bar')
      expect(Select.emitted('update:modelValue')[0]).toEqual([['foo', 'bar']])
    })

    it('will not trigger the input event when multiple is true and selection is repeated', () => {
      const Select = shallowMount(VueSelect, {
        props: {
          multiple: true,
          modelValue: ['foo ', 'bar'],
          options: ['foo', 'bar', 'baz'],
        },
      })

      Select.vm.select('bar')
      expect(Select.emitted('update:modelValue')).toBeFalsy()
    })
  })

  describe('option:selecting Event', () => {
    it('will trigger the option:selecting event when an option is selected', () => {
      const Select = shallowMount(VueSelect)
      Select.vm.select('bar')
      expect(Select.emitted('option:selecting')[0]).toEqual(['bar'])
    })

    it('will trigger the option:selecting event regardless of current value', () => {
      const Select = shallowMount(VueSelect, {
        props: { modelValue: ['foo'], options: ['foo', 'bar'] },
      })
      Select.vm.select('foo')
      Select.vm.select('bar')
      expect(Select.emitted('option:selecting')).toEqual([['foo'], ['bar']])
    })

    it('will trigger the option:selecting event with current selected item when multiple is true', () => {
      const Select = shallowMount(VueSelect, {
        props: { multiple: true, modelValue: ['foo'], options: ['foo', 'bar'] },
      })
      Select.vm.select('bar')
      expect(Select.emitted('option:selecting')[0]).toEqual(['bar'])
    })

    it('will trigger the option:selecting event regardless of current value when multiple is true', () => {
      const Select = shallowMount(VueSelect, {
        props: {
          multiple: true,
          modelValue: ['foo', 'bar'],
          options: ['foo', 'bar'],
        },
      })
      Select.vm.select('bar')
      Select.vm.select('bar')
      expect(Select.emitted('option:selecting')).toEqual([['bar'], ['bar']])
    })
  })

  describe('option:deselected Event', () => {
    it('will trigger the option:deselected event when an option is deselected', () => {
      const Select = shallowMount(VueSelect, {
        props: { modelValue: ['foo'], options: ['foo', 'bar'] },
      })
      Select.vm.deselect('foo')
      expect(Select.emitted('option:deselected')[0]).toEqual(['foo'])
    })

    it('will trigger the option:deselected event regardless of current value', () => {
      const Select = shallowMount(VueSelect, {
        props: { modelValue: ['foo'], options: ['foo', 'bar'] },
      })
      Select.vm.deselect('foo')
      Select.vm.deselect('bar')
      expect(Select.emitted('option:deselected')).toEqual([['foo'], ['bar']])
    })

    it('will trigger the option:selected event with current selected item when multiple is true', () => {
      const Select = shallowMount(VueSelect, {
        props: { multiple: true, modelValue: ['foo'], options: ['foo', 'bar'] },
      })
      Select.vm.deselect('bar')
      expect(Select.emitted('option:deselected')[0]).toEqual(['bar'])
    })

    it('will trigger the option:selected event regardless of current value when multiple is true', () => {
      const Select = shallowMount(VueSelect, {
        props: {
          multiple: true,
          modelValue: ['foo', 'bar'],
          options: ['foo', 'bar'],
        },
      })
      Select.vm.deselect('bar')
      Select.vm.deselect('bar')
      expect(Select.emitted('option:deselected')).toEqual([['bar'], ['bar']])
    })
  })
})
