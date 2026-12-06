# Task 27: Employee Salary Processor
# Process salaries for N employees. Calculate bonus based on experience
# and tax based on salary.

n = int(input("Enter number of employees: "))

highest_final_salary = 0
lowest_final_salary = 0

i = 1
while i <= n:
    print("Employee", i)
    salary = float(input("Salary: "))
    experience = float(input("Experience: "))

    if experience >= 5:
        bonus_rate = 10
    elif experience >= 3:
        bonus_rate = 7
    else:
        bonus_rate = 5
    bonus = (salary * bonus_rate) / 100

    if salary >= 70000:
        tax_rate = 14
    elif salary >= 40000:
        tax_rate = 11
    else:
        tax_rate = 5
    tax = (salary * tax_rate) / 100

    final_salary = salary + bonus - tax

    print("Bonus: Rs.", bonus)
    print("Tax: Rs.", tax)
    print("Final salary: Rs.", final_salary)
    print()

    if i == 1:
        highest_final_salary = final_salary
        lowest_final_salary = final_salary
    else:
        if final_salary > highest_final_salary:
            highest_final_salary = final_salary
        if final_salary < lowest_final_salary:
            lowest_final_salary = final_salary

    i += 1

print("Highest final salary: Rs.", highest_final_salary)
print("Lowest final salary: Rs.", lowest_final_salary)
