import React from 'react';
import { cn } from '@/utils/formatters';

interface BaseFieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
}

export const FieldWrapper: React.FC<BaseFieldProps & { children: React.ReactNode }> = ({
  label,
  htmlFor,
  error,
  hint,
  required,
  className,
  children,
}) => (
  <div className={cn('space-y-1.5', className)}>
    <label htmlFor={htmlFor} className="block text-sm font-medium text-[#18181B]">
      {label}
      {required && <span className="ml-0.5 text-red-600">*</span>}
    </label>
    {children}
    {hint && !error && <p className="text-xs text-[#71717A]">{hint}</p>}
    {error && (
      <p role="alert" className="text-xs font-medium text-red-600">
        {error}
      </p>
    )}
  </div>
);

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, id, name, error, hint, required, className, ...props }, ref) => {
    const fieldId = id || name || label.toLowerCase().replace(/\s+/g, '-');
    return (
      <FieldWrapper label={label} htmlFor={fieldId} error={error} hint={hint} required={required}>
        <input
          ref={ref}
          id={fieldId}
          name={name}
          aria-invalid={Boolean(error)}
          className={cn(
            'block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#71717A] transition-colors',
            error
              ? 'border-red-400 focus:border-red-500'
              : 'border-[#E5E7EB] hover:border-[#D1D5DB] focus:border-[#14532D]',
            className
          )}
          {...props}
        />
      </FieldWrapper>
    );
  }
);
Input.displayName = 'Input';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  hint?: string;
  options: Array<{ value: string; label: string }>;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, id, name, error, hint, required, options, className, ...props }, ref) => {
    const fieldId = id || name || label.toLowerCase().replace(/\s+/g, '-');
    return (
      <FieldWrapper label={label} htmlFor={fieldId} error={error} hint={hint} required={required}>
        <select
          ref={ref}
          id={fieldId}
          name={name}
          aria-invalid={Boolean(error)}
          className={cn(
            'block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#18181B] transition-colors',
            error
              ? 'border-red-400 focus:border-red-500'
              : 'border-[#E5E7EB] hover:border-[#D1D5DB] focus:border-[#14532D]',
            className
          )}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </FieldWrapper>
    );
  }
);
Select.displayName = 'Select';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, id, name, error, hint, required, className, ...props }, ref) => {
    const fieldId = id || name || label.toLowerCase().replace(/\s+/g, '-');
    return (
      <FieldWrapper label={label} htmlFor={fieldId} error={error} hint={hint} required={required}>
        <textarea
          ref={ref}
          id={fieldId}
          name={name}
          aria-invalid={Boolean(error)}
          className={cn(
            'block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#71717A] transition-colors',
            error
              ? 'border-red-400 focus:border-red-500'
              : 'border-[#E5E7EB] hover:border-[#D1D5DB] focus:border-[#14532D]',
            className
          )}
          {...props}
        />
      </FieldWrapper>
    );
  }
);
Textarea.displayName = 'Textarea';
