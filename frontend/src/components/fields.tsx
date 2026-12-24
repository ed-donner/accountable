import { Check, ChevronDown } from 'lucide-react'
import { Select } from 'radix-ui'
import { type InputHTMLAttributes, type ReactNode, useId } from 'react'
import { type Control, type FieldValues, type Path, type UseFormReturn, useController } from 'react-hook-form'

interface FieldProps<Values extends FieldValues> {
  form: UseFormReturn<Values>
  name: Path<Values>
  label: string
  wide?: boolean
}

function Field({
  id,
  label,
  wide,
  error,
  children,
}: {
  id: string
  label: string
  wide?: boolean
  error?: string
  children: ReactNode
}) {
  return (
    <div className={wide ? 'field wide' : 'field'}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <p className="error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}

const invalidProps = (id: string, error?: string) =>
  error ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {}

type TextFieldProps<Values extends FieldValues> = FieldProps<Values> &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'form' | 'name'> & { suffix?: string }

export function TextField<Values extends FieldValues>(props: TextFieldProps<Values>) {
  const { form, name, label, wide, suffix, type = 'text', ...input } = props
  const id = useId()
  const error = form.getFieldState(name, form.formState).error?.message
  const control = (
    <input
      {...input}
      {...form.register(name)}
      {...invalidProps(id, error)}
      id={id}
      type={type}
      className="control"
      autoComplete="off"
    />
  )
  return (
    <Field {...{ id, label, wide, error }}>
      {suffix ? (
        <div className="suffixed">
          {control}
          <span aria-hidden>{suffix}</span>
        </div>
      ) : (
        control
      )}
    </Field>
  )
}

export function DateField<Values extends FieldValues>(props: FieldProps<Values> & { withTime?: boolean }) {
  const { withTime, ...rest } = props
  // Sans maximum, Chrome laisse taper une année à six chiffres.
  return withTime ? (
    <TextField {...rest} type="datetime-local" max="9999-12-31T23:59" />
  ) : (
    <TextField {...rest} type="date" max="9999-12-31" />
  )
}

export function TextAreaField<Values extends FieldValues>({ form, name, label, wide = true }: FieldProps<Values>) {
  const id = useId()
  const error = form.getFieldState(name, form.formState).error?.message
  return (
    <Field {...{ id, label, wide, error }}>
      <textarea {...form.register(name)} {...invalidProps(id, error)} id={id} className="control" />
    </Field>
  )
}

export interface Option {
  value: string
  label: string
}
export interface OptionGroup {
  label?: string
  options: Option[]
}

// Radix réserve la chaîne vide : ce texte représente « aucun choix » dans la liste.
const NONE = 'none'

export function SelectField<Values extends FieldValues>({
  form,
  name,
  label,
  wide,
  groups,
  noneLabel,
  onChange,
}: FieldProps<Values> & {
  groups: OptionGroup[]
  /** Si présent, un choix vide porte ce nom. */
  noneLabel?: string
  /** Remplace l'enregistrement simple de la valeur, quand un choix modifie d'autres champs. */
  onChange?: (value: string) => void
}) {
  const id = useId()
  const {
    field: { ref, value: selected, onChange: select },
    fieldState,
  } = useController({ control: form.control as Control<Values>, name })
  const error = fieldState.error?.message
  const all: OptionGroup[] = noneLabel ? [{ options: [{ value: '', label: noneLabel }] }, ...groups] : groups
  return (
    <Field {...{ id, label, wide, error }}>
      <Select.Root
        value={selected || NONE}
        onValueChange={(value) => (onChange ?? select)(value === NONE ? '' : value)}
      >
        <Select.Trigger {...invalidProps(id, error)} id={id} ref={ref} className="control select-trigger">
          <Select.Value />
          <Select.Icon asChild>
            <ChevronDown size={16} aria-hidden />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content className="select-content" position="popper" sideOffset={4}>
            <Select.Viewport>
              {all.map((group, index) => (
                <Select.Group key={group.label ?? index}>
                  {group.label && <Select.Label className="select-label">{group.label}</Select.Label>}
                  {group.options.map((option) => (
                    <Select.Item key={option.value} value={option.value || NONE} className="select-item">
                      <Select.ItemText>{option.label}</Select.ItemText>
                      <Select.ItemIndicator>
                        <Check size={15} aria-hidden />
                      </Select.ItemIndicator>
                    </Select.Item>
                  ))}
                </Select.Group>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </Field>
  )
}
